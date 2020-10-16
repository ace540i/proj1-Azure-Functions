export const enumValueToIndex = (list: Array<string>, value: string): number => list.findIndex((x) => x === value);
export const enumIndexToValue = (list: Array<string>, value: number): string => list[value];
