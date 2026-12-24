import { Injectable } from "@nestjs/common";
import { isDemoRole, type DemoRole } from "../../../common/types/demo-role";
@Injectable() export class DemoStrategy { validateRole(input:string):DemoRole { if(!isDemoRole(input)) return "CUSTOMER"; return input; } }
