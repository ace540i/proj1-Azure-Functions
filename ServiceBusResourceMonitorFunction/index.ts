import { AzureFunction, Context } from '@azure/functions';
import moment from 'moment';
import { uniq, get } from 'lodash';
import {
  getMessageLifecycleHandler,
  MessageLifecycleHandler,
  getServiceBusManager,
} from '../utils/service-bus/serviceBus';
import ServiceBusManager from '../utils/service-bus/ServiceBusManager';
import * as apiClient from '../services/api-client';
let serviceBusName = null;
const QUEUE_TOPIC_MAX_MESSAGES = 1000;
const QUEUE_TOPIC_MAX_DEAD_LETTER_MESSAGES = 0;
const QUEUE_TOPIC_OLDEST_MESSAGE_MAX_MIN = 60; // in miniutes;
const QUEUE_TOPIC_OLDEST_DEAD_LETTER_MESSAGE_MAX_SEC = 60; // in seconds => 1 mn. We use seconds as unit to be more accurate when comparing;
const QUEUE_TOPIC_SIZE = 700; // in MB;
// qt : queue_topic
let missing_topic_subs_list_to_report = [];
let qt_max_msg_list_to_report = [];
let qt_max_deadletter_msg_list_to_report = [];
let qt_oldest_msg_list_to_report = [];
let qt_oldest_deadletter_msg_list_to_report = [];
let qt_size_list_to_report = [];

const ServiceBusResourceMonitorFunction: AzureFunction = async function (context: Context): Promise<void> {
  const serviceBusManager: ServiceBusManager = getServiceBusManager();
  serviceBusName = (await serviceBusManager.getNamespaceProperties()).name;
  context.log.info(
    `Executing function ServiceBusResourceMonitorFunction at new Date().toISOString() for ${serviceBusName}`,
  );
  // initializing reports arrays at each schedule execution
  missing_topic_subs_list_to_report = [];
  qt_max_msg_list_to_report = [];
  qt_max_deadletter_msg_list_to_report = [];
  qt_oldest_msg_list_to_report = [];
  qt_oldest_deadletter_msg_list_to_report = [];
  qt_size_list_to_report = [];

  await handleQueueList(context, serviceBusManager);
  await handleTopicList(context, serviceBusManager);

  if (
    qt_max_msg_list_to_report.length == 0 &&
    qt_max_deadletter_msg_list_to_report.length == 0 &&
    qt_oldest_msg_list_to_report.length == 0 &&
    qt_oldest_deadletter_msg_list_to_report.length == 0 &&
    qt_size_list_to_report.length == 0
  ) {
    context.log.info('Nothing to report, everything looks good!');
  } else {
    const mail: { alertsListToReport: string; subject: string } = { alertsListToReport: '', subject: '' };
    const alertsListToReport = getAlertsListToReport();
    if (serviceBusName) mail.subject = `Service Bus Resources Summary for ${serviceBusName}`;
    mail.alertsListToReport = JSON.stringify(alertsListToReport);
    //emailing summary report
    await apiClient.sendTrackingQueueTopicMailSummary(mail);
  }
};

const handleQueueList = async (context: Context, serviceBusManager: ServiceBusManager) => {
  context.log.verbose(`Handling Queue list for ${serviceBusName}`);
  const queueList: string[] = await serviceBusManager.getQueues();
  for (const queueName of queueList) {
    await handleMessageMetrics(context, serviceBusManager, 'queue', queueName, null);
  }

  await handleQueueOrTopicSize(context, serviceBusManager, queueList, 'queue');
};

const handleTopicList = async (context: Context, serviceBusManager: ServiceBusManager) => {
  context.log.verbose(`Handling Topic list for ${serviceBusName}`);
  const topicList: string[] = await serviceBusManager.getTopics();
  const topicAndSubscriptionList: { topic: string; subscription: string }[] = [];
  for (const topic of topicList) {
    const subscriptionList = await serviceBusManager.getSubscriptions(topic);
    if (subscriptionList.length > 0) {
      for (const subscription of subscriptionList) {
        topicAndSubscriptionList.push({ topic: topic, subscription: subscription });
      }
    } else {
      missing_topic_subs_list_to_report.push(topic);
    }
  }

  for (const topicAndSub of topicAndSubscriptionList) {
    await handleMessageMetrics(context, serviceBusManager, 'topic', null, topicAndSub);
  }

  await handleQueueOrTopicSize(context, serviceBusManager, topicList, 'topic');
};

const handleMessageMetrics = async (
  context: Context,
  serviceBusManager: ServiceBusManager,
  subject: 'queue' | 'topic',
  queueName: string,
  topicAndSub?: { topic: string; subscription: string },
) => {
  let queueOrTopicSubName = queueName;
  let queueOrTopicSubDesc = queueName;
  if (subject == 'topic') {
    queueOrTopicSubName = `${topicAndSub?.subscription} of ${topicAndSub?.topic}`;
    queueOrTopicSubDesc = `${topicAndSub?.topic} on subscription: ${topicAndSub?.subscription}`;
  }

  //1- number of messages on any queue/topic exceeds 1000. make this threshold value configurable.
  const queueOrTopicTotalMessageCount =
    subject == 'queue'
      ? (await serviceBusManager.getQueueRuntimeProperties(queueName)).totalMessageCount
      : (await serviceBusManager.getSubscriptionRuntimeProperties(topicAndSub?.topic, topicAndSub?.subscription))
          .totalMessageCount;

  if (queueOrTopicTotalMessageCount > get(process.env, 'QUEUE_TOPIC_MAX_MESSAGES', QUEUE_TOPIC_MAX_MESSAGES)) {
    const messageToDisplay = `Maximum total messages reached for the ${subject} ${queueOrTopicSubDesc} - ${queueOrTopicTotalMessageCount}`;
    context.log.info(messageToDisplay);
    qt_max_msg_list_to_report.push(`${queueOrTopicSubName} - ${queueOrTopicTotalMessageCount}`);
  } else {
    context.log.verbose(
      `Maximum messages not reached for the ${subject} ${queueOrTopicSubDesc} - ${queueOrTopicTotalMessageCount}`,
    );
  }

  //2- number of messages on any dead letter queue/topic exceeds 0. make this threshold value configurable.
  const queueOrTopicDeadLetterMessageCount =
    subject == 'queue'
      ? (await serviceBusManager.getQueueRuntimeProperties(queueName)).deadLetterMessageCount
      : (await serviceBusManager.getSubscriptionRuntimeProperties(topicAndSub?.topic, topicAndSub?.subscription))
          .deadLetterMessageCount;
  if (
    queueOrTopicDeadLetterMessageCount >
    get(process.env, 'QUEUE_TOPIC_MAX_DEAD_LETTER_MESSAGES', QUEUE_TOPIC_MAX_DEAD_LETTER_MESSAGES)
  ) {
    const messageToDisplay = `Maximum deadletter messages reached for the ${subject} ${queueOrTopicSubName} - ${queueOrTopicDeadLetterMessageCount}`;
    context.log.info(messageToDisplay);
    qt_max_deadletter_msg_list_to_report.push(`${queueOrTopicSubName} - ${queueOrTopicDeadLetterMessageCount}`);
  } else {
    context.log.verbose(
      `Maximum deadletter messages not reached for the ${subject} ${queueOrTopicSubName} - ${queueOrTopicDeadLetterMessageCount}`,
    );
  }

  //3-the oldest message on the queue/topic is more than x mins
  if (queueOrTopicTotalMessageCount > 0) {
    const messageLifecycleHandler: MessageLifecycleHandler =
      subject === 'queue'
        ? getMessageLifecycleHandler(queueName)
        : getMessageLifecycleHandler(topicAndSub?.topic, topicAndSub?.subscription);
    const queueOrTopicMessages = await messageLifecycleHandler.getMessages(1); // getting oldest message
    if (
      queueOrTopicMessages.length > 0 &&
      moment().diff(queueOrTopicMessages[0].enqueuedTimeUtc, 'minutes') >
        get(process.env, 'QUEUE_TOPIC_OLDEST_MESSAGE_MAX_MIN', QUEUE_TOPIC_OLDEST_MESSAGE_MAX_MIN)
    ) {
      const messageToDisplay = `Oldest message on the ${subject} ${queueOrTopicSubName} is more than ${get(
        process.env,
        'QUEUE_TOPIC_OLDEST_MESSAGE_MAX_MIN',
        QUEUE_TOPIC_OLDEST_MESSAGE_MAX_MIN,
      )} mins`;
      context.log.info(messageToDisplay);
      qt_oldest_msg_list_to_report.push(
        `${queueOrTopicSubName} - ${moment(queueOrTopicMessages[0].enqueuedTimeUtc)
          .tz('America/New_York')
          .format('MM/DD/YYYY hh:mm A z')}`,
      );
    } else {
      context.log.verbose(
        `Oldest message on the ${subject} ${queueOrTopicSubName} is less than ${get(
          process.env,
          'QUEUE_TOPIC_OLDEST_MESSAGE_MAX_MIN',
          QUEUE_TOPIC_OLDEST_MESSAGE_MAX_MIN,
        )} mins or no message found`,
      );
    }
  }

  //4-the oldest message on the deadletter queue/topic is more than x seconds
  if (queueOrTopicDeadLetterMessageCount > 0) {
    const messageLifecycleHandler: MessageLifecycleHandler =
      subject === 'queue'
        ? getMessageLifecycleHandler(queueName)
        : getMessageLifecycleHandler(topicAndSub?.topic, topicAndSub?.subscription);
    const queueOrTopicDLMessages = await messageLifecycleHandler.getMessages(1, true); // getting oldest message on deadletter queue/topic
    if (
      queueOrTopicDLMessages.length > 0 &&
      moment().diff(queueOrTopicDLMessages[0].enqueuedTimeUtc, 'seconds') >
        get(
          process.env,
          'QUEUE_TOPIC_OLDEST_DEAD_LETTER_MESSAGE_MAX_SEC',
          QUEUE_TOPIC_OLDEST_DEAD_LETTER_MESSAGE_MAX_SEC,
        )
    ) {
      const messageToDisplay = `Oldest deadletter message on the ${subject} ${queueOrTopicSubName} is more than ${get(
        process.env,
        'QUEUE_TOPIC_OLDEST_DEAD_LETTER_MESSAGE_MAX_SEC',
        QUEUE_TOPIC_OLDEST_DEAD_LETTER_MESSAGE_MAX_SEC,
      )} sec(s)`;
      context.log.info(messageToDisplay);
      qt_oldest_deadletter_msg_list_to_report.push(
        `${queueOrTopicSubName} - ${moment(queueOrTopicDLMessages[0].enqueuedTimeUtc)
          .tz('America/New_York')
          .format('MM/DD/YYYY hh:mm A z')}`,
      );
    } else {
      context.log.verbose(
        `Oldest deadletter message on the ${subject} ${queueOrTopicSubName} is less than ${get(
          process.env,
          'QUEUE_TOPIC_OLDEST_DEAD_LETTER_MESSAGE_MAX_SEC',
          QUEUE_TOPIC_OLDEST_DEAD_LETTER_MESSAGE_MAX_SEC,
        )} sec(s) or no message found`,
      );
    }
  }
};

const handleQueueOrTopicSize = async (
  context: Context,
  serviceBusManager: ServiceBusManager,
  queueOrTopicList: string[],
  subject: 'queue' | 'topic',
) => {
  for (const queueOrTopicName of queueOrTopicList) {
    //5- the size (MB) is greater than x. make x configurable
    let queueOrTopicSize =
      subject == 'queue'
        ? (await serviceBusManager.getQueueRuntimeProperties(queueOrTopicName)).sizeInBytes
        : (await serviceBusManager.getTopicRuntimeProperties(queueOrTopicName)).sizeInBytes;
    queueOrTopicSize = queueOrTopicSize / 1000000; // converting from Bytes to MB
    if (queueOrTopicSize > get(process.env, 'QUEUE_TOPIC_SIZE', QUEUE_TOPIC_SIZE)) {
      const messageToDisplay = `${subject} size is reached for the ${subject} ${queueOrTopicName} - ${queueOrTopicSize} MB`;
      context.log.info(messageToDisplay);
      qt_size_list_to_report.push(`${queueOrTopicName} - ${queueOrTopicSize}`);
    } else {
      context.log.verbose(
        `${subject} size is not reached for the ${subject} ${queueOrTopicName} - ${queueOrTopicSize}`,
      );
    }
  }
};

const getAlertsListToReport = () => {
  const listToEmail: {
    max_msg: {
      threshold: number;
      list: string[];
    };
    max_deadletter_msg: {
      threshold: number;
      list: string[];
    };
    oldest_msg: {
      threshold: string;
      list: string[];
    };
    oldest_deadletter_msg: {
      threshold: string;
      list: string[];
    };
    size_msges: {
      threshold: string;
      list: string[];
    };
    missing_topic_subs_list: string[];
  } = {
    max_msg: {
      threshold: Number(get(process.env, 'QUEUE_TOPIC_MAX_MESSAGES', QUEUE_TOPIC_MAX_MESSAGES)),
      list: [],
    },
    max_deadletter_msg: {
      threshold: Number(get(process.env, 'QUEUE_TOPIC_MAX_DEAD_LETTER_MESSAGES', QUEUE_TOPIC_MAX_DEAD_LETTER_MESSAGES)),
      list: [],
    },
    oldest_msg: {
      threshold: `${get(process.env, 'QUEUE_TOPIC_OLDEST_MESSAGE_MAX_MIN', QUEUE_TOPIC_OLDEST_MESSAGE_MAX_MIN)} mins`,
      list: [],
    },
    oldest_deadletter_msg: {
      threshold: `${get(
        process.env,
        'QUEUE_TOPIC_OLDEST_DEAD_LETTER_MESSAGE_MAX_SEC',
        QUEUE_TOPIC_OLDEST_DEAD_LETTER_MESSAGE_MAX_SEC,
      )} sec(s)`,
      list: [],
    },
    size_msges: {
      threshold: `${get(process.env, 'QUEUE_TOPIC_SIZE', QUEUE_TOPIC_SIZE)} MB`,
      list: [],
    },
    missing_topic_subs_list: [],
  };
  listToEmail.max_msg.list = uniq(qt_max_msg_list_to_report);
  listToEmail.max_deadletter_msg.list = uniq(qt_max_deadletter_msg_list_to_report);
  listToEmail.oldest_msg.list = uniq(qt_oldest_msg_list_to_report);
  listToEmail.oldest_deadletter_msg.list = uniq(qt_oldest_deadletter_msg_list_to_report);
  listToEmail.size_msges.list = uniq(qt_size_list_to_report);
  listToEmail.missing_topic_subs_list = uniq(missing_topic_subs_list_to_report);
  return listToEmail;
};

export default ServiceBusResourceMonitorFunction;
