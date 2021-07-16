import { AzureFunction, Context } from '@azure/functions';
import moment from 'moment-timezone';
import { ICorpPhysicianDTO, IPhysicianDTO } from '../types';
import * as apiCorp from '../services/api-corp';
import * as apiClient from '../services/api-client';
import { mapToObject } from '../utils/mapper';
import { mappingPhysician } from '../utils/mapper/physician';

const physiciansDataImporter: AzureFunction = async function (context: Context): Promise<void> {
  try {
    context.log.info('Start PhysiciansImportFunction: ', moment().utc().seconds(0).milliseconds(0).toISOString());

    const physicians = await apiClient.queryPhysicians();

    if (!physicians.length) {
      context.log.info(`No unsynced physicians to be processed`);
    } else {
      context.log.info(`Got ${physicians.length} data from Corp DB...`);
    }

    for (const physician of physicians) {
      let providers: ICorpPhysicianDTO[] = [];

      try {
        const { providers: data } = await apiCorp.getProviderItem(physician.npi);

        providers = [...data];
      } catch (e) {
        context.log.error(
          `An error occurred while fetching from Corp with npi ${physician.npi}, will be skipped`,
          e.message,
        );
        continue;
      }

      if (!providers?.length) {
        continue;
      }

      const [provider] = providers;
      const mappedPhysician = mapToObject<Omit<IPhysicianDTO, 'id' | 'alertId'>>(mappingPhysician, provider);

      context.log.info(`Updating physician with npi ${mappedPhysician.npi}`);
      await apiClient.updatePhysician(physician.id, mappedPhysician);
    }

    context.log.info('Finish PhysiciansImportFunction: ', moment().utc().seconds(0).milliseconds(0).toISOString());
  } catch (e) {
    context.log.error(`Error while fetching physicians from Corp DB or updating data in PLAC.`);
    context.log.error(e.message);
    throw e;
  }
};

export default physiciansDataImporter;
