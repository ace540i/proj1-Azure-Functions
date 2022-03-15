import { Context } from '@azure/functions';
import {
  ServiceBusAdministrationClient,
  NamespaceProperties,
  TopicRuntimeProperties,
  QueueRuntimeProperties,
  SubscriptionRuntimeProperties,
} from '@azure/service-bus';

export default class ServiceBusManager {
  private sbAdminClient: ServiceBusAdministrationClient;
  constructor(public context?: Context) {
    this.sbAdminClient = new ServiceBusAdministrationClient(process.env['AzureWebJobsServiceBus']);
  }

  async getNamespaceProperties(): Promise<NamespaceProperties> {
    return await this.sbAdminClient.getNamespaceProperties();
  }

  async getQueueRuntimeProperties(queue: string): Promise<QueueRuntimeProperties> {
    return await this.sbAdminClient.getQueueRuntimeProperties(queue);
  }

  async getTopicRuntimeProperties(topicName: string): Promise<TopicRuntimeProperties> {
    return await this.sbAdminClient.getTopicRuntimeProperties(topicName);
  }

  async getSubscriptionRuntimeProperties(
    topicName: string,
    subscriptionName: string,
  ): Promise<SubscriptionRuntimeProperties> {
    return await this.sbAdminClient.getSubscriptionRuntimeProperties(topicName, subscriptionName);
  }

  /**
   * get topic list
   * @returns the topic list
   */
  async getTopics(): Promise<string[]> {
    const topicListAsPaginationList = this.sbAdminClient.listTopics();
    return await this.handlePaginationList(topicListAsPaginationList);
  }

  /**
   * get queue list
   * @returns the queue list
   */
  async getQueues(): Promise<string[]> {
    const queueListAsPaginationList = this.sbAdminClient.listQueues();
    return await this.handlePaginationList(queueListAsPaginationList);
  }

  /**
   * get subscription list
   * @returns the subscription list for a given topic
   */
  async getSubscriptions(topic: string): Promise<string[]> {
    const subscriptionListAsPaginationList = this.sbAdminClient.listSubscriptions(topic);
    return await this.handlePaginationList(subscriptionListAsPaginationList, true);
  }

  private async handlePaginationList(paginationList, isSubscription?: boolean): Promise<string[]> {
    const itemList: string[] = [];
    let listItem = paginationList.next();
    while (!(await listItem).done) {
      const queueName = (await listItem).value;
      if (isSubscription) itemList.push(queueName.subscriptionName);
      else itemList.push(queueName.name);
      listItem = paginationList.next();
    }
    return itemList;
  }
}
