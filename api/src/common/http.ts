import { Request } from 'express';
import { CallerContext } from './caller-context';

/** Express request with the values this API attaches. */
export interface ApiRequest extends Request {
  caller?: CallerContext;
  requestId?: string;
}
