import { AzureFunction, Context } from '@azure/functions';
import { getMessageLifecycleHandler, MessageLifecycleHandler } from '../utils/service-bus/serviceBus';
// list of queue
const queueList = [process.env.IMMEDIATE_REPORT_QUEUE];
const QUEUE_TOPIC_MAXIMUM_MESSAGES = 1000;
const HandleKeepTrackQueueAndTopicFunction: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('Runing function HandleKeepTrackQueueAndTopicFunction');
  for (const queue of queueList) {
    const messageLifecycleHandler: MessageLifecycleHandler = getMessageLifecycleHandler(queue);
    const queueMessages = await messageLifecycleHandler.getMessages();
    if (queueMessages.length > QUEUE_TOPIC_MAXIMUM_MESSAGES) {
      context.log.info(`Maximum messages number reached for the queue ${queue}`);
      context.log.info('Sending email to spectra.placsupport@fmc-na.com...');
    }
  }
};

export default HandleKeepTrackQueueAndTopicFunction;
