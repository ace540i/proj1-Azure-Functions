import { Context } from '@azure/functions';
import { ServiceBusClient, ServiceBusSender } from '@azure/service-bus';

/**
 * buffer service bus messages until ready to send them all together
 * provide efficient amqp connection use
 * even if we could maintain long lived services bus connections, there is no pooling currently
 * its simpler that way
 */
export default class ServiceBusBuffer {
  private sendersCache: { [topicOrQueue: string]: ServiceBusSender } = {};

  constructor(
    public context?: Context,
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
  public async execute(): Promise<void> {
    const sbClient = new ServiceBusClient(process.env['AzureWebJobsServiceBus']);
    // topic
    try {
      for (const [topic, records] of this.topicBufferMap.entries()) {
        await this.sendMessagesToTopic(sbClient, topic, records);
      }

      // queue
      for (const [queue, records] of this.queueBufferMap.entries()) {
        await this.sendMessagesToQueue(sbClient, queue, records);
      }
    } catch (err) {
      this.context?.log.error('[SERVICE_BUS] Error occurred: ', err);
      this.context?.log.error('---------------- ', { ...err });
    } finally {
      this.queueBufferMap.clear();
      this.topicBufferMap.clear();
    }
    // as a singleton instance must be cleared between execution
  }

  /**
   * send messages to a topic
   */
  private async sendMessagesToTopic(
    sbClient: ServiceBusClient,
    topic: string,
    messages: Record<string, string | number | Date>[],
  ) {
    const sender = this.sendersCache[topic] ?? sbClient.createSender(topic);
    this.sendersCache[topic] = sender;
    for (const message of messages) {
      console.log('SENDER FUCK', JSON.stringify(sender));
      await sender.sendMessages({ body: message });
    }
    // not close the sender to reuse the connection later
  }

  /**
   * send messages to the queue
   */
  private async sendMessagesToQueue(
    sbClient: ServiceBusClient,
    queue: string,
    messages: Record<string, string | number | Date>[],
  ) {
    const sender = this.sendersCache[queue] ?? sbClient.createSender(queue);
    this.sendersCache[queue] = sender;
    for (const message of messages) {
      await sender.sendMessages({ body: message });
    }
    // not close the sender to reuse the connection later
  }
}
