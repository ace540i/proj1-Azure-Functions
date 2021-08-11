import { ServiceBusClient } from '@azure/service-bus';

/**
 * buffer service bus messages until ready to send them all together
 * provide efficient amqp connection use
 * even if we could maintain long lived services bus connections, there is no pooling currently
 * its simpler that way
 */
export default class ServiceBusBuffer {
  private static instance: ServiceBusBuffer | null = null;
  constructor(
    private topicBufferMap: Map<string, Record<string, string | number | Date>[]> = new Map(),
    private queueBufferMap: Map<string, Record<string, string | number | Date>[]> = new Map(),
  ) {}

  /**
   * bufferize a single message to the service bus topic
   * @param topic the topic to send the messsage to
   * @param body the message body
   */
  public sendToServiceBusTopic(topic: string, body: Record<string, any>): ServiceBusBuffer {
    const topicBuffer = this.getTopicBuffer(topic);
    topicBuffer.push(body);
    // create if not exist, else juste replace with the same
    this.topicBufferMap.set(topic, topicBuffer);
    return this;
  }

  /**
   * bufferize multiple messages to the service bus topic
   * @param topic the topic to send the messsage to
   * @param body the messages bodies
   */
  public sendBatchToServiceBusTopic(topic: string, messages: Record<string, any>[]): ServiceBusBuffer {
    const topicBuffer = this.getTopicBuffer(topic);
    topicBuffer.push(...messages);
    // create if not exist, else juste replace with the same
    this.topicBufferMap.set(topic, topicBuffer);
    return this;
  }
  private getTopicBuffer(topic: string): Record<string, string | number | Date>[] {
    const topicBuffer = this.topicBufferMap.get(topic);
    return topicBuffer ?? [];
  }

  /**
   * bufferize a single message to the service bus queue
   * @param queue the queue to send the messsage to
   * @param body the message body
   */
  public sendToServiceBusQueue(queue: string, body: Record<string, any>): ServiceBusBuffer {
    const queueBuffer = this.getQueueBuffer(queue);
    queueBuffer.push(body);
    // create if not exist, else juste replace with the same
    this.queueBufferMap.set(queue, queueBuffer);
    return this;
  }

  /**
   * bufferize multiple messages to the service bus queue
   * @param queue the queue to send the messsage to
   * @param body the messages bodies
   */
  public sendBatchToServiceBusQueue(queue: string, messages: Record<string, any>[]): ServiceBusBuffer {
    const queueBuffer = this.getQueueBuffer(queue);
    queueBuffer.push(...messages);
    // create if not exist, else juste replace with the same
    this.queueBufferMap.set(queue, queueBuffer);
    return this;
  }
  private getQueueBuffer(queue: string): Record<string, string | number | Date>[] {
    const queueBuffer = this.queueBufferMap.get(queue);
    return queueBuffer ?? [];
  }

  /**
   * send all bufferized messages to the service bus queues and topics
   *
   */
  public async execute() {
    const sbClient = ServiceBusClient.createFromConnectionString(process.env['AzureWebJobsServiceBus']);
    // topic
    try {
      for (const [topic, records] of this.topicBufferMap.entries()) {
        const topicClient = sbClient.createTopicClient(topic);
        const sender = topicClient.createSender();
        await sender.sendBatch(records.map((record) => ({ body: record })));

        await topicClient.close();
      }

      // queue
      for (const [topic, records] of this.queueBufferMap.entries()) {
        const queueClient = sbClient.createQueueClient(topic);
        const sender = queueClient.createSender();
        await sender.sendBatch(records.map((record) => ({ body: record })));

        await queueClient.close();
      }
    } catch (err) {
      console.error('[SERVICE_BUS] Error occurred: ', err);
      console.error('---------------- ', { ...err });
    } finally {
      this.queueBufferMap.clear();
      this.topicBufferMap.clear();
    }
    // as a singleton instance must be cleared between execution
  }
}
