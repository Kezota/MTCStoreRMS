import { RequestParamHandler } from "express";
import { AppError } from "../utils/http/AppError";

const MAX_ID = 2147483647; // largest INT in MySQL

/** An id that can't exist is "not found", instead of an error in the database */
export const validId: RequestParamHandler = (_req, _res, next, id) => {
  if (/^\d+$/.test(id) && Number(id) <= MAX_ID) next();
  else next(new AppError("Data tidak ditemukan", 404));
};
