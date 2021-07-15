import { AzureFunction, Context } from '@azure/functions';
import moment from 'moment-timezone';
import parser from 'xml2json';
import { ICorpPhysicianDTO, IPhysicianDTO } from '../types';
import * as apiCorp from '../services/api-corp';
import { mapToObject } from '../utils/mapper';
import { mappingPhysician } from '../utils/mapper/physician';

const physiciansDataImporter: AzureFunction = async function (context: Context): Promise<void> {
  try {
    context.log.info('Start job: ', moment().utc().seconds(0).milliseconds(0).toISOString());

    // TODO Implement GET endpoint
    const physicians: IPhysicianDTO[] = [
      { npi: '1194121897' } as IPhysicianDTO,
      { npi: '1609963271' } as IPhysicianDTO,
      { npi: '3339897653' } as IPhysicianDTO,
      { npi: '1811136039' } as IPhysicianDTO,
      { npi: '5556666666' } as IPhysicianDTO,
      { npi: '5556666666' } as IPhysicianDTO,
    ];

    context.log.info(`Get ${physicians.length} data from Corp DB...`);

    for (const physician of physicians) {
      const xml = await apiCorp.getProviderItem(physician.npi);

      if (!xml?.length) {
        continue;
      }

      try {
        const provider: ICorpPhysicianDTO = JSON.parse(parser.toJson(xml));
        const mappedPhysician = mapToObject<Partial<ICorpPhysicianDTO>>(mappingPhysician, provider);

        context.log.error(`Updating physician with npi ${mappedPhysician.npi}`);
        // TODO Implement PUT endpoint
        console.log('----- mappedPhysician', mappedPhysician);
      } catch {
        context.log.error(`Could not parse xml ${xml}, will be skipped`);
      }
    }

    context.log.info('Finish job: ', moment().utc().seconds(0).milliseconds(0).toISOString());
  } catch (e) {
    context.log.error(`Error while fetching physicians from Corp DB or updating data in PLAC.`);
    context.log.error(e.message);
    throw e;
  }
};

export default physiciansDataImporter;
