import { ServiceBusClient } from '@azure/service-bus';

export const sendToServiceBusTopic = async (topic: string, body: Record<string, any>): Promise<void> => {
  const sbClient = ServiceBusClient.createFromConnectionString(process.env['AzureWebJobsServiceBus']);
  const topicClient = sbClient.createTopicClient(topic);
  const sender = topicClient.createSender();

  try {
    await sender.send({ body });

    await topicClient.close();
  } catch (err) {
    console.error('[SERVICE_BUS] Error occurred: ', err);
  } finally {
    await sbClient.close();
  }
};
