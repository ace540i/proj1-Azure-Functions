import { Context } from '@azure/functions';
import { ServiceBusAdministrationClient, TopicRuntimeProperties, QueueRuntimeProperties } from '@azure/service-bus';

export default class ServiceBusManager {
  private sbAdminClient: ServiceBusAdministrationClient;
  private topicOrQueue: string;
  constructor(topicOrQueue?: string, private souscription?: string, public context?: Context) {
    this.sbAdminClient = new ServiceBusAdministrationClient(process.env['AzureWebJobsServiceBus']);
    this.topicOrQueue = topicOrQueue;
  }

  async getQueueRuntimeProperties(): Promise<QueueRuntimeProperties> {
    return this.sbAdminClient.getQueueRuntimeProperties(this.topicOrQueue);
  }

  async getTopicRuntimeProperties(): Promise<TopicRuntimeProperties> {
    return this.sbAdminClient.getTopicRuntimeProperties(this.topicOrQueue);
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

  private async handlePaginationList(paginationList): Promise<string[]> {
    const itemList: string[] = [];
    let listItem = paginationList.next();
    while (!(await listItem).done) {
      const queueName = (await listItem).value;
      itemList.push(queueName.name);
      listItem = paginationList.next();
    }
    return itemList;
  }
}
