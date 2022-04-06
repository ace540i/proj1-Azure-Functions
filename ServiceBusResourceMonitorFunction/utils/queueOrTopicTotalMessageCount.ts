import ServiceBusManager from '../../utils/service-bus/ServiceBusManager';
const queueOrTopicTotalMessageCount = async (
  serviceBusManager: ServiceBusManager,
  queueOrTopic: string,
  subscription?: string,
) => {
  try {
    const queueOrTopicTotalMessageCount = subscription
      ? (await serviceBusManager.getSubscriptionRuntimeProperties(queueOrTopic, subscription)).activeMessageCount
      : (await serviceBusManager.getQueueRuntimeProperties(queueOrTopic)).activeMessageCount;

    return queueOrTopicTotalMessageCount;
  } catch (error) {
    serviceBusManager.context?.log.error('[SERVICE_BUS] Error occurred: ', error);
    throw error;
  }
};
export default queueOrTopicTotalMessageCount;
