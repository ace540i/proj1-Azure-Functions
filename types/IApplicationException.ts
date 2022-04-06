export interface IApplicationException {
  process: string;
  errorText: string;
  errorData?: Record<string, any>;
  processData?: Record<string, any>;
}
