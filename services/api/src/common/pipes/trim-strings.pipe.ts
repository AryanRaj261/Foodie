import { ArgumentMetadata, Injectable, PipeTransform } from "@nestjs/common";
@Injectable()
export class TrimStringsPipe implements PipeTransform { transform(value: unknown, _metadata: ArgumentMetadata) { return value; } }
