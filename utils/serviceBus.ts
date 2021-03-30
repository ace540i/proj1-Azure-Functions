import { ReceiveMode, ServiceBusClient } from '@azure/service-bus';
import { GroupedResultData, ResultDataDTO } from '../types';

export const sendToServiceBusTopic = async (
  topic: string,
  body: Record<string, any> | Record<string, any>[],
): Promise<void> => {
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

export const sendToServiceBusQueue = async (queue: string, body: Record<string, any>): Promise<void> => {
  const sbClient = ServiceBusClient.createFromConnectionString(process.env['AzureWebJobsServiceBus']);
  const queueClient = sbClient.createQueueClient(queue);
  const sender = queueClient.createSender();

  try {
    await sender.send({ body });

    await queueClient.close();
  } catch (err) {
    console.error('[SERVICE_BUS] Error occurred: ', err);
  } finally {
    await sbClient.close();
  }
};

export const getQueueMessages = async <T = any>(queue: string, maxMessage = 10): Promise<Array<T>> => {
  const sbClient = ServiceBusClient.createFromConnectionString(process.env['AzureWebJobsServiceBus']);
  const data = [];

  try {
    const queueClient = sbClient.createQueueClient(queue);
    const receiver = queueClient.createReceiver(ReceiveMode.receiveAndDelete);

    let isDone = false;

    while (!isDone) {
      const messages = await receiver.receiveMessages(maxMessage);

      if (messages.length === 0) {
        isDone = true;
      } else {
        for (const message of messages) {
          if (message && message.body) {
            data.push(message.body);
          }
        }
      }
    }

    await receiver.close();
    await queueClient.close();
  } catch (err) {
    console.error('[SERVICE_BUS] Error occurred: ', err);
  } finally {
    await sbClient.close();
  }

  return data;
};

export const sendBatchToServiceBus = async (
  groupedResults: GroupedResultData | ResultDataDTO[],
  topic: string,
): Promise<void[]> => {
  const promises = [];

  for (const group of groupedResults) {
    if (topic === process.env.NON_ELIGIBLE_TEST_TOPIC) {
      promises.push(
        sendToServiceBusTopic(topic, {
          reason: 'No loading rule for this test',
          resultData: group,
        }),
      );
    } else {
      promises.push(sendToServiceBusTopic(topic, group));
    }
  }

  return Promise.all(promises);
};

export const sendCanceledToServiceBus = async (
  groupedResults: GroupedResultData | ResultDataDTO[],
  type: 'covid' | 'non-covid',
): Promise<void[]> => {
  const promises = [];

  for (const group of groupedResults) {
    promises.push(
      sendToServiceBusTopic(process.env.CANCELED_TEST_TOPIC, {
        type,
        resultData: group,
      }),
    );
  }

  return Promise.all(promises);
};
