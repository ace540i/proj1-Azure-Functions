import { AzureFunction, Context } from '@azure/functions';
import {
  getMessageLifecycleHandler,
  MessageLifecycleHandler,
  getServiceBusManager,
} from '../utils/service-bus/serviceBus';
import ServiceBusManager from '../utils/service-bus/ServiceBusManager';
import * as apiClient from '../services/api-client';
const QUEUE_TOPIC_MAXIMUM_MESSAGES = 1000;
const QUEUE_TOPIC_OLDEST_MESSAGE_MAX_MIN = 60; // in miniutes;
const QUEUE_TOPIC_SIZE = 512; // in MB;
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
  await handleQueueOrTopicList(context, serviceBusManager, queueList, 'queue');
};

const handleTopicList = async (context: Context, serviceBusManager: ServiceBusManager) => {
  context.log.info('Handling Topic list');
  const topicList: string[] = await serviceBusManager.getTopics();
  await handleQueueOrTopicList(context, serviceBusManager, topicList, 'topic');
};

const handleQueueOrTopicList = async (
  context: Context,
  serviceBusManager: ServiceBusManager,
  queueOrTopicList: string[],
  subject: 'queue' | 'topic',
) => {
  for (const queueOrTopicName of queueOrTopicList) {
    //1- number of messages on any queue/topic exceeds 1000. make this threshold value configurable.
    const messageLifecycleHandler: MessageLifecycleHandler = getMessageLifecycleHandler(queueOrTopicName);
    const queueOrTopicMessages = await messageLifecycleHandler.getMessages();
    if (queueOrTopicMessages && queueOrTopicMessages.length > QUEUE_TOPIC_MAXIMUM_MESSAGES) {
      const messageToSend = `Maximum messages number reached for the ${subject} ${queueOrTopicName}`;
      context.log.info(messageToSend);
      context.log.info('Sending email to spectra.placsupport@fmc-na.com...');
      mail.message = messageToSend;
      await apiClient.sendSimpleGenericMail(mail);
    } else {
      context.log.info(`Maximum messages number not reached for the ${subject} ${queueOrTopicName}`);
    }

    //2-the oldest message on the queue is more than x mins. Make queue/topic name and x configurable
    queueOrTopicMessages &&
      queueOrTopicMessages.sort(
        (qMessageA, qMessageB) => qMessageA.enqueuedTimeUtc.getTime() - qMessageB.enqueuedTimeUtc.getTime(),
      );
    if (
      queueOrTopicMessages.length > 0 &&
      queueOrTopicMessages[0].enqueuedTimeUtc.getUTCMinutes() > QUEUE_TOPIC_OLDEST_MESSAGE_MAX_MIN
    ) {
      const messageToSend = `Oldest message on the ${subject} ${queueOrTopicName} is more than ${QUEUE_TOPIC_OLDEST_MESSAGE_MAX_MIN} minutes`;
      context.log.info(messageToSend);
      context.log.info('Sending email to spectra.placsupport@fmc-na.com...');
      mail.message = messageToSend;
      await apiClient.sendSimpleGenericMail(mail);
    } else {
      context.log.info(
        `Oldest message on the ${subject} ${queueOrTopicName} is less than ${QUEUE_TOPIC_OLDEST_MESSAGE_MAX_MIN} minutes`,
      );
    }

    //3- the size (MB) is greater than x. make x configurable
    const queueOrTopicSize =
      subject == 'queue'
        ? (await serviceBusManager.getQueueRuntimeProperties(queueOrTopicName)).sizeInBytes
        : (await serviceBusManager.getTopicRuntimeProperties(queueOrTopicName)).sizeInBytes;
    if (queueOrTopicSize > QUEUE_TOPIC_SIZE) {
      const messageToSend = `${subject} size is reached for the ${subject} ${queueOrTopicName}`;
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
