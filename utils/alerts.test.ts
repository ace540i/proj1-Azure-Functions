import { getMicroResultDataDto, getResultDataDto } from '../test-data/alerts';
import { getAlertUniqueKey } from './alerts';

describe('getAlertuniquekey()', () => {
  it('should return a composed key for micro test category test result', () => {
    const testResultDto = getMicroResultDataDto();
    const { requisitionId, accessionNumber, orderTestCode } = testResultDto;
    const key = getAlertUniqueKey(testResultDto);
    expect(key).toEqual(`${requisitionId}_${accessionNumber}_${orderTestCode}`);
  });
  it('should return a alert call data PK for non micro test result', () => {
    const testResultDto = getResultDataDto();
    const { alertCallDataPk } = testResultDto;
    const key = getAlertUniqueKey(testResultDto);
    expect(key).toEqual(alertCallDataPk.toString());
  });
});

// import { AzureFunction, Context } from '@azure/functions';
// import { ServiceBusReceivedMessage } from '@azure/service-bus';
// import * as apiClient from '../services/api-client';
// import PlPdfService from '../services/PlPdfService';
// import { getMessageLifecycleHandlerMock, getMessages } from '../test-data/utils/service-bus';
// import { ICreatePlPdf, ProblemReportEnum } from '../types';
// import * as serviceBus from '../utils/service-bus/serviceBus';
// import * as alerts from '../utils/alerts';

// describe('Function: Handle Generate HCV Report Function', () => {
//   const messageLifecycleHandlerMock = getMessageLifecycleHandlerMock();

//   jest.spyOn(serviceBus, 'getMessageLifecycleHandler').mockReturnValue(messageLifecycleHandlerMock);

//   const context: Context = ({
//     log: {
//       verbose: jest.fn(),
//       info: jest.fn(),
//       error: jest.fn(),
//       warn: jest.fn(),
//     },
//   } as unknown) as Context;

//   // describe cant be async so dynamic module import is done in beforeAll
//   let generatePlEcmpdPdf: AzureFunction;

//   const spyGlobal = {
//     getMessagesByType: messageLifecycleHandlerMock.getMessagesByType.mockImplementation(
//       () => [] as ServiceBusReceivedMessage[],
//     ),
//     appendMessages: messageLifecycleHandlerMock.appendMessages.mockImplementation(),
//   };

//   beforeAll(async () => {
//     const { default: defaultExport } = await import('./index');
//     generatePlEcmpdPdf = defaultExport;
//   });

//   afterEach(() => {
//     jest.clearAllMocks();
//   });

//   it('should call api method with alerts ID for create the pl ECMPD report', async () => {
//     const hlabNum1 = 'A120B11';
//     const hlabNum2 = 'A120B12';

//     const pdf1: ICreatePlPdf = {
//       ids: [123],
//       type: ProblemReportEnum.ECMPD,
//     };

//     const pdf2: ICreatePlPdf = {
//       ids: [456],
//       type: ProblemReportEnum.ECMPD,
//     };

//     const spy = {
//       getQueueMessages: messageLifecycleHandlerMock.getMessages.mockResolvedValue(
//         getMessages([{ id: 123 }, { id: 456 }]),
//       ),
//       generatePlPdf: jest.spyOn(apiClient, 'generatePlPdf').mockResolvedValue(true),
//       PlPdfService: jest.spyOn(PlPdfService, 'generatePdf'),
//       loggerInfo: jest.spyOn(context.log, 'info'),
//       completeMessages: messageLifecycleHandlerMock.completeMessages.mockResolvedValue(),
//       generateHCVReport: jest.spyOn(alerts, 'generateHCVReport').mockResolvedValue({
//         successIds: [123, 456],
//         errorIds: [],
//       }),
//     };

//     await generatePlEcmpdPdf(context);

//     expect(spy.PlPdfService).toBeCalledTimes(2);
//     expect(spy.PlPdfService).toHaveBeenNthCalledWith(1, context, [123], 'test', ProblemReportEnum.ECMPD);
//     expect(spy.PlPdfService).toHaveBeenNthCalledWith(2, context, [456], 'test', ProblemReportEnum.ECMPD);

//     expect(spy.getQueueMessages).toHaveBeenCalled();

//     expect(spy.generatePlPdf).toBeCalledTimes(2);
//     expect(spy.generatePlPdf).toHaveBeenNthCalledWith(1, pdf1);
//     expect(spy.generatePlPdf).toHaveBeenNthCalledWith(2, pdf2);

//     expect(spy.loggerInfo).toBeCalledTimes(6);
//     expect(spy.completeMessages).toHaveBeenCalled();
//   });

//   it('should not call api if no alert is in the queue', async () => {
//     const spy = {
//       getQueueMessages: messageLifecycleHandlerMock.getMessages.mockResolvedValue([]),
//       PlPdfService: jest.spyOn(PlPdfService, 'generatePdf'),
//       loggerInfo: jest.spyOn(context.log, 'info'),
//       loggerWarn: jest.spyOn(context.log, 'warn'),
//       completeMessages: messageLifecycleHandlerMock.completeMessages.mockResolvedValue(),
//       generateHCVReport: jest.spyOn(alerts, 'generateHCVReport').mockResolvedValue({
//         successIds: [],
//         errorIds: [],
//       }),
//     };

//     await generatePlEcmpdPdf(context);

//     expect(spy.getQueueMessages).toHaveBeenCalled();
//     expect(spy.PlPdfService).not.toHaveBeenCalled();
//     expect(spy.loggerInfo).toBeCalledTimes(2);
//     expect(spy.loggerWarn).not.toHaveBeenCalled();
//     expect(spy.completeMessages).toHaveBeenCalled();
//   });

//   it('should complete only success messages and retry error ones', async () => {
//     const messages = getMessages([{ id: 111 }, { id: 112 }, { id: 112 }, { id: 113 }, { id: 114 }]);
//     const hlabNum1 = 'A120001';
//     const hlabNum2 = 'A120002';
//     const hlabNum3 = 'A120003';
//     const hlabNum4 = 'A120004';

//     const testError = new Error('test');

//     const spy = {
//       getQueueMessages: messageLifecycleHandlerMock.getMessages.mockResolvedValue(messages),
//       generatePdf: jest.spyOn(PlPdfService, 'generatePdf').mockImplementation((context, ids) => {
//         if (ids[0] === 112) {
//           return Promise.reject(testError);
//         }

//         return Promise.resolve();
//       }),
//       loggerInfo: jest.spyOn(context.log, 'info'),
//       generateHCVReport: jest.spyOn(alerts, 'generateHCVReport').mockResolvedValue({
//         successIds: [111, 112, 113, 114],
//         errorIds: [],
//       }),
//     };

//     await generatePlEcmpdPdf(context);

//     expect(messageLifecycleHandlerMock.appendMessages).toHaveBeenCalledTimes(4);
//     expect(messageLifecycleHandlerMock.completeMessages).toHaveBeenCalledWith(true);
//     expect(messageLifecycleHandlerMock.tryRetry).toHaveBeenCalledWith(true);

//     expect(messageLifecycleHandlerMock.appendMessages).toHaveBeenNthCalledWith(1, 'success', [{ body: { id: 111 } }]);
//     expect(messageLifecycleHandlerMock.appendMessages).toHaveBeenNthCalledWith(2, 'error', [
//       { body: { id: 112 } },
//       { body: { id: 112 } },
//     ]);
//     expect(messageLifecycleHandlerMock.appendMessages).toHaveBeenNthCalledWith(3, 'success', [{ body: { id: 113 } }]);
//     expect(messageLifecycleHandlerMock.appendMessages).toHaveBeenNthCalledWith(4, 'success', [{ body: { id: 114 } }]);
//   });

//   it('should complete only success messages and retry error also errors from groupProblemIds', async () => {
//     const messages = getMessages([{ id: 111 }, { id: 112 }, { id: 112 }, { id: 113 }, { id: 114 }, { id: 115 }]);
//     const hlabNum1 = 'A120001';
//     const hlabNum2 = 'A120002';
//     const hlabNum3 = 'A120003';
//     const hlabNum4 = 'A120004';

//     const testError = new Error('test');

//     const spy = {
//       getQueueMessages: messageLifecycleHandlerMock.getMessages.mockResolvedValue(messages),
//       generatePdf: jest.spyOn(PlPdfService, 'generatePdf').mockImplementation((context, ids) => {
//         if (ids[0] === 112) {
//           return Promise.reject(testError);
//         }

//         return Promise.resolve();
//       }),
//       loggerInfo: jest.spyOn(context.log, 'info'),
//       generateHCVReport: jest.spyOn(alerts, 'generateHCVReport').mockResolvedValue({
//         successIds: [111, 112, 113, 114],
//         errorIds: [115],
//       }),
//     };

//     await generatePlEcmpdPdf(context);

//     expect(messageLifecycleHandlerMock.appendMessages).toHaveBeenCalledTimes(5);
//     expect(messageLifecycleHandlerMock.completeMessages).toHaveBeenCalledWith(true);
//     expect(messageLifecycleHandlerMock.tryRetry).toHaveBeenCalledWith(true);

//     expect(messageLifecycleHandlerMock.appendMessages).toHaveBeenNthCalledWith(1, 'success', [{ body: { id: 111 } }]);
//     expect(messageLifecycleHandlerMock.appendMessages).toHaveBeenNthCalledWith(2, 'error', [
//       { body: { id: 112 } },
//       { body: { id: 112 } },
//     ]);
//     expect(messageLifecycleHandlerMock.appendMessages).toHaveBeenNthCalledWith(3, 'success', [{ body: { id: 113 } }]);
//     expect(messageLifecycleHandlerMock.appendMessages).toHaveBeenNthCalledWith(4, 'success', [{ body: { id: 114 } }]);
//     expect(messageLifecycleHandlerMock.appendMessages).toHaveBeenNthCalledWith(5, 'error', [{ body: { id: 115 } }]);
//   });
// });
