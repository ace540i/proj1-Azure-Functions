import { Context } from '@azure/functions';
import ServiceBusManager from '../../utils/service-bus/ServiceBusManager';
const queueOrTopicTotalMessageCount = async (
  context: Context,
  serviceBusManager: ServiceBusManager,
  // subject: 'queue' | 'topic',
  queueName: string,
  // topicAndSub?: { topic: string; subscription: string },
) => {
  try {
    // let queueOrTopicSubName = queueName;
    // let queueOrTopicSubDesc = queueName;

    // if (subject == 'topic') {
    //   const topicAndSub: string[] = await serviceBusManager.getSubscriptions(queueName)
    //   // for (const topic of topicAndSub) {
    //   queueOrTopicSubName = topicAndSub[0];
    // queueOrTopicSubName = `${topicAndSub?.subscription} of ${topicAndSub?.topic}`;
    // queueOrTopicSubDesc = `${topicAndSub?.topic} on subscription: ${topicAndSub?.subscription}`;
    // }
    // }

    const totalMessageCount = (await serviceBusManager.getQueueRuntimeProperties(queueName)).activeMessageCount;
    // subject == 'queue'
    //   ? (await serviceBusManager.getQueueRuntimeProperties(queueName)).activeMessageCount
    //   : (await serviceBusManager.getSubscriptionRuntimeProperties(queueName, queueOrTopicSubName))
    //     .totalMessageCount;
    return totalMessageCount;
  } catch (error) {
    context?.log.error('[SERVICE_BUS] Error occurred: ', error);
    throw error;
  }
};
export default queueOrTopicTotalMessageCount;
