import { AzureFunction, Context } from '@azure/functions';
import moment from 'moment';
import {
  getMessageLifecycleHandler,
  MessageLifecycleHandler,
  getServiceBusManager,
} from '../utils/service-bus/serviceBus';
import ServiceBusManager from '../utils/service-bus/ServiceBusManager';
import * as apiClient from '../services/api-client';
const QUEUE_TOPIC_MAXIMUM_MESSAGES = 1000;
const QUEUE_TOPIC_MAXIMUM_DEAD_LETTER_MESSAGES = 0;
const QUEUE_TOPIC_OLDEST_MESSAGE_MAX_MIN = 60; // in miniutes;
const QUEUE_TOPIC_OLDEST_DEAD_LETTER_MESSAGE_MAX_TIME = 60; // in seconds => 1 mn. We use seconds as unit to be more accurate when comparing;
const QUEUE_TOPIC_SIZE = 10000000; // in Bytes;
const mail: { message: string; subject: string } = { message: '', subject: 'Queue and Topic Tracking Alert' };

const HandleKeepTrackQueueAndTopicFunction: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('Executing function HandleKeepTrackQueueAndTopicFunction at:', new Date().toISOString());
  const serviceBusManager: ServiceBusManager = getServiceBusManager();
  await handleQueueList(context, serviceBusManager);
  await handleTopicList(context, serviceBusManager);
};

const handleQueueList = async (context: Context, serviceBusManager: ServiceBusManager) => {
  context.log.info('Handling Queue list');
  const queueList: string[] = await serviceBusManager.getQueues();
  for (const queueName of queueList) {
    await handleMessageMetrics(context, serviceBusManager, 'queue', queueName, null);
  }

  await handleQueueOrTopicSize(context, serviceBusManager, queueList, 'queue');
};

const handleTopicList = async (context: Context, serviceBusManager: ServiceBusManager) => {
  context.log.info('Handling Topic list');
  const topicList: string[] = await serviceBusManager.getTopics();
  const topicAndSubscriptionList: { topic: string; subscription: string }[] = [];
  for (const topic of topicList) {
    const subscriptionList = await serviceBusManager.getSubscriptions(topic);
    for (const subscription of subscriptionList) {
      topicAndSubscriptionList.push({ topic: topic, subscription: subscription });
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
  if (subject === 'topic')
    queueOrTopicSubName = `${topicAndSub?.topic} with subscription: ${topicAndSub?.subscription}`;
  //1- number of messages on any queue/topic exceeds 1000. make this threshold value configurable.
  const queueOrTopicTotalMessageCount =
    subject == 'queue'
      ? (await serviceBusManager.getQueueRuntimeProperties(queueName)).totalMessageCount
      : (await serviceBusManager.getSubscriptionRuntimeProperties(topicAndSub?.topic, topicAndSub?.subscription))
          .totalMessageCount;
  if (queueOrTopicTotalMessageCount > QUEUE_TOPIC_MAXIMUM_MESSAGES) {
    const messageToSend = `Maximum total messages reached for the ${subject}: ${queueOrTopicSubName}`;
    context.log.info(messageToSend);
    context.log.info('Sending email to spectra.placsupport@fmc-na.com...');
    mail.message = messageToSend;
    await apiClient.sendSimpleGenericMail(mail);
  } else {
    context.log.info(`Maximum messages not reached for the ${subject}: ${queueOrTopicSubName}`);
  }

  //2- number of messages on any dead letter queue/topic exceeds 0. make this threshold value configurable.
  const queueOrTopicDeadLetterMessageCount =
    subject == 'queue'
      ? (await serviceBusManager.getQueueRuntimeProperties(queueName)).deadLetterMessageCount
      : (await serviceBusManager.getSubscriptionRuntimeProperties(topicAndSub?.topic, topicAndSub?.subscription))
          .deadLetterMessageCount;
  if (queueOrTopicDeadLetterMessageCount > QUEUE_TOPIC_MAXIMUM_DEAD_LETTER_MESSAGES) {
    const messageToSend = `Maximum deadletter messages reached for the ${subject}: ${queueOrTopicSubName}`;
    context.log.info(messageToSend);
    context.log.info('Sending email to spectra.placsupport@fmc-na.com...');
    mail.message = messageToSend;
    await apiClient.sendSimpleGenericMail(mail);
  } else {
    context.log.info(`Maximum deadletter messages not reached for the ${subject}: ${queueOrTopicSubName}`);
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
      moment().diff(queueOrTopicMessages[0].enqueuedTimeUtc, 'minutes') > QUEUE_TOPIC_OLDEST_MESSAGE_MAX_MIN
    ) {
      const messageToSend = `Oldest message on the ${subject} ${queueOrTopicSubName} is more than ${QUEUE_TOPIC_OLDEST_MESSAGE_MAX_MIN} minutes`;
      context.log.info(messageToSend);
      context.log.info('Sending email to spectra.placsupport@fmc-na.com...');
      mail.message = messageToSend;
      await apiClient.sendSimpleGenericMail(mail);
    } else {
      context.log.info(
        `Oldest message on the ${subject}: ${queueOrTopicSubName} is less than ${QUEUE_TOPIC_OLDEST_MESSAGE_MAX_MIN} minutes or no message found`,
      );
    }
  }

  //4-the oldest message on the deadletter queue/topic is more than x seconds
  if (queueOrTopicDeadLetterMessageCount > 0) {
    const messageLifecycleHandler: MessageLifecycleHandler =
      subject === 'queue'
        ? getMessageLifecycleHandler(queueName)
        : getMessageLifecycleHandler(topicAndSub?.topic, topicAndSub?.subscription);
    const queueOrTopicMessages = await messageLifecycleHandler.getMessages(1, true); // getting oldest message on deadletter queue/topic
    if (
      queueOrTopicMessages.length > 0 &&
      moment().diff(queueOrTopicMessages[0].enqueuedTimeUtc, 'seconds') >
        QUEUE_TOPIC_OLDEST_DEAD_LETTER_MESSAGE_MAX_TIME
    ) {
      const messageToSend = `Oldest deadletter message on the ${subject} ${queueOrTopicSubName} is more than ${QUEUE_TOPIC_OLDEST_DEAD_LETTER_MESSAGE_MAX_TIME} second(s)`;
      context.log.info(messageToSend);
      context.log.info('Sending email to spectra.placsupport@fmc-na.com...');
      mail.message = messageToSend;
      await apiClient.sendSimpleGenericMail(mail);
    } else {
      context.log.info(
        `Oldest deadletter message on the ${subject}: ${queueOrTopicSubName} is less than ${QUEUE_TOPIC_OLDEST_DEAD_LETTER_MESSAGE_MAX_TIME} minutes or no message found`,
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
    const queueOrTopicSize =
      subject == 'queue'
        ? (await serviceBusManager.getQueueRuntimeProperties(queueOrTopicName)).sizeInBytes
        : (await serviceBusManager.getTopicRuntimeProperties(queueOrTopicName)).sizeInBytes;
    if (queueOrTopicSize > QUEUE_TOPIC_SIZE) {
      const messageToSend = `${subject} size ${QUEUE_TOPIC_SIZE} is reached for the ${subject} ${queueOrTopicName} with size ${queueOrTopicSize}`;
      context.log.info(messageToSend);
      context.log.info('Sending email to spectra.placsupport@fmc-na.com...');
      mail.message = messageToSend;
      await apiClient.sendSimpleGenericMail(mail);
    } else {
      context.log.info(`${subject} size is not reached for the ${subject} ${queueOrTopicName}`);
    }
  }
};

export default HandleKeepTrackQueueAndTopicFunction;
