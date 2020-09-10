import { Context } from '@azure/functions';
import serviceBusTopicTrigger from './index';
import * as findExistingAlert from './utils/find-existing-alert';
import * as serviceBus from '../utils/serviceBus';

const testItems = [
  {
    requisitionId: '00001FS',
    patientId: '8000044444',
    accessionNo: '700111ZZZ',
    compoundTestCode: '762',
    testCode: '762D',
    testName: 'Culture, Stool',
    resultName: 'LEVOFLOXACIN',
    textualNumericResult: '<=1',
    orderMethod: 'HEMO',
  },
];

const nonEligibleMessage = {
  reason: 'Cancelled test',
  resultData: [
    {
      requisitionId: '00001FS',
      patientId: '8000044444',
      accessionNo: '700111ZZZ',
      compoundTestCode: '762',
      testCode: '762D',
      testName: 'Culture, Stool',
      resultName: 'LEVOFLOXACIN',
      textualNumericResult: '<=1',
      orderMethod: 'HEMO',
    },
  ],
};

describe('Method: serviceBusTopicTrigger()', () => {
  it('should call sendToServiceBusTopic if no alert exists', async () => {
    const spyAlert = jest.spyOn(findExistingAlert, 'findExistingAlertForTestResult').mockResolvedValue(null);
    const spyForward = jest.spyOn(serviceBus, 'sendToServiceBusTopic').mockReturnThis();

    process.env.NON_ELIGIBLE_TEST_TOPIC = 'topic-name';

    const log = jest.fn();
    const context = {
      log,
    };

    await serviceBusTopicTrigger((context as unknown) as Context, testItems);

    expect(spyAlert).toBeCalled();
    expect(spyForward).toBeCalledWith('topic-name', nonEligibleMessage);
  });
});
