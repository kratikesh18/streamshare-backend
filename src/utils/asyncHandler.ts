import { NextFunction, Request, RequestHandler, Response } from "express";

function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<any>,
): RequestHandler {
  return async function (req, res, next) {
    try {
      await fn(req, res, next);
    } catch (error) {
      console.log("/n", error);
      next(error);
    }
  };
}
export { asyncHandler };
