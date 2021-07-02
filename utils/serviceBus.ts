import { ReceiveMode, SendableMessageInfo, ServiceBusClient } from '@azure/service-bus';
import { PartitionKeyCB } from '../TierClassificationFunction/types';
import { GroupedResultData, ResultDataDTO } from '../types';

export const sendToServiceBusTopic = async (
  topic: string,
  body: Record<string, any> | Record<string, any>[],
  partitionKeyCB?: PartitionKeyCB,
): Promise<void> => {
  const sbClient = ServiceBusClient.createFromConnectionString(process.env['AzureWebJobsServiceBus']);
  const topicClient = sbClient.createTopicClient(topic);
  const sender = topicClient.createSender();

  try {
    const payload: SendableMessageInfo = {
      body,
    };
    if (partitionKeyCB) {
      payload.partitionKey = partitionKeyCB((Array.isArray(body) ? body[0] : body) as ResultDataDTO);
    }
    await sender.send(payload);

    await topicClient.close();
  } catch (err) {
    console.error('[SERVICE_BUS] Error occurred: ', err);
    console.error('---------------- ', { ...err });
  } finally {
    await sbClient.close();
  }
};

export const sendToServiceBusQueue = async (
  queue: string,
  body: Record<string, any>,
  partitionKeyCB?: PartitionKeyCB,
): Promise<void> => {
  const sbClient = ServiceBusClient.createFromConnectionString(process.env['AzureWebJobsServiceBus']);
  const queueClient = sbClient.createQueueClient(queue);
  const sender = queueClient.createSender();

  try {
    const payload: SendableMessageInfo = {
      body,
    };
    if (partitionKeyCB) {
      payload.partitionKey = partitionKeyCB(body as ResultDataDTO);
    }
    await sender.send(payload);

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
  partitionKeyCB?: PartitionKeyCB,
): Promise<void[]> => {
  const promises = [];

  for (const group of groupedResults) {
    if (topic === process.env.NON_ELIGIBLE_TEST_TOPIC) {
      promises.push(
        sendToServiceBusTopic(
          topic,
          {
            reason: 'No loading rule for this test',
            resultData: group,
          },
          partitionKeyCB,
        ),
      );
    } else if (topic === process.env.TIER_CLASSIFICATION_TOPIC) {
      const eligibleTopic = `${topic}-${group[0].hlabNumber[group[0].hlabNumber.length - 1]}`;
      promises.push(
        sendToServiceBusTopic(
          eligibleTopic,
          {
            reason: 'No loading rule for this test',
            resultData: group,
          },
          partitionKeyCB,
        ),
      );
    } else {
      promises.push(sendToServiceBusTopic(topic, group, partitionKeyCB));
    }
  }

  return Promise.all(promises);
};

export const sendCanceledToServiceBus = async (groupedResults: GroupedResultData): Promise<void[]> => {
  return Promise.all(
    groupedResults.map((group) => {
      sendToServiceBusTopic(process.env.CANCELED_TEST_TOPIC, { resultData: group });
    }),
  );
};
