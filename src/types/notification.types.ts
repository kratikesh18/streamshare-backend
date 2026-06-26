import  { Document, Types } from "mongoose";

export interface INotification  extends Document{
  actor: Types.ObjectId;
  receiver: Types.ObjectId;
  entity: Types.ObjectId;
  entityType: string;
  isUnRead: boolean;
  status: string;
}
