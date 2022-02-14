import moment from 'moment-timezone';
import { AzureFunction, Context } from '@azure/functions';
import { pick } from 'lodash';
import { ResultDataDTO } from '../types';
import * as apiClient from '../services/api-client';
import { ISpecimenCondition } from '../types/ISpecimenCondition';
import { TSpecimenConditionIdentifiers } from '../services/api-client';

const handleSpecimenCondition: AzureFunction = async function (
  context: Context,
  resultData: ResultDataDTO,
): Promise<void> {
  context.log.info('ServiceBus topic trigger function processed message', resultData);

  const payload: Partial<ISpecimenCondition> = {
    requisitionId: resultData.requisitionId,
    accessionNumber: resultData.accessionNumber,
    patientId: resultData.patientId,
    orderTestCode: resultData.orderTestCode,
    resultTestCode: resultData.resultTestCode,
    specimenName: resultData.orderTestName,
    comment: resultData.textualResultFull,
    timeUpdated: moment.utc().toISOString(),
  };

  try {
    const existingSpecimenCondition = await apiClient.getExistingSpecimenCondition(
      pick(payload, [
        'requisitionId',
        'accessionNumber',
        'patientId',
        'orderTestCode',
        'resultTestCode',
      ]) as TSpecimenConditionIdentifiers,
    );

    if (existingSpecimenCondition) {
      await apiClient.updateSpecimenCondition({
        ...existingSpecimenCondition,
        ...payload,
      });
      return;
    }

    await apiClient.createSpecimenCondition({ timeCreated: moment.utc().toISOString(), ...payload });
  } catch (e) {
    context.log.error('[ERROR] Unable to create specimen condition.', e.message);
    throw e;
  }
};

export default handleSpecimenCondition;
