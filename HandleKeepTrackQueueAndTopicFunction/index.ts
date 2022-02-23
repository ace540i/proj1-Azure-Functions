import { AzureFunction, Context } from '@azure/functions';
import { getMessageLifecycleHandler, MessageLifecycleHandler } from '../utils/service-bus/serviceBus';
// list of queue
const queueList = [process.env.IMMEDIATE_REPORT_QUEUE];
const QUEUE_TOPIC_MAXIMUM_MESSAGES = 1000;
const QUEUE_TOPIC_OLDEST_MESSAGE_MAX_MIN = 60;
const HandleKeepTrackQueueAndTopicFunction: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('Runing function HandleKeepTrackQueueAndTopicFunction');
  for (const queue of queueList) {
    const messageLifecycleHandler: MessageLifecycleHandler = getMessageLifecycleHandler(queue);
    const queueMessages = await messageLifecycleHandler.getMessages();
    if (queueMessages.length > QUEUE_TOPIC_MAXIMUM_MESSAGES) {
      context.log.info(`Maximum messages number reached for the queue ${queue}`);
      context.log.info('Sending email to spectra.placsupport@fmc-na.com...');
      return;
    }

    queueMessages.sort(
      (qMessageA, qMessageB) => qMessageA.enqueuedTimeUtc.getTime() - qMessageB.enqueuedTimeUtc.getTime(),
    );
    if (queueMessages[0].enqueuedTimeUtc.getUTCMinutes() > QUEUE_TOPIC_OLDEST_MESSAGE_MAX_MIN) {
      context.log.info(
        `Oldest message on the queue ${queue} is more than ${QUEUE_TOPIC_OLDEST_MESSAGE_MAX_MIN} minutes`,
      );
      context.log.info('Sending email to spectra.placsupport@fmc-na.com...');
      return;
    }
  }
};

export default HandleKeepTrackQueueAndTopicFunction;
