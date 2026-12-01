import { DatabaseError } from "pg";

export const DbError =  (error: unknown, code : string, constraint: string): boolean => {

return error instanceof DatabaseError && error.code === code &&  error.constraint === constraint;


}