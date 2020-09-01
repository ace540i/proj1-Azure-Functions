export type MappingFunction = (input: Record<string, unknown>) => string | number;

export type MapperObject = Record<string, string | MappingFunction>;

export const mapToObject = <T extends Record<string, any> = Record<string, any>>(
  mapper: MapperObject,
  sourceObject: Record<string, any>,
): T => {
  const destObject: Record<string, any> = {};

  Object.keys(mapper).map((key) => {
    if (typeof mapper[key] === 'string') {
      destObject[key] = sourceObject[mapper[key] as string];
    }

    if (typeof mapper[key] === 'function') {
      const mappingFunction: MappingFunction = mapper[key] as MappingFunction;
      const mappingResult = mappingFunction(sourceObject);
      destObject[key] = mappingResult;
    }
  });

  return destObject as T;
};
