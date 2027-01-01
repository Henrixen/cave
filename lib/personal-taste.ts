import type {Entry} from "../app/data";
export function personalTastePatch(original:number[],previous:Entry|undefined,profile:number[]):Partial<Entry>{
 if(profile.length!==4||profile.some(v=>!Number.isInteger(v)||v<0||v>5))throw Error("Velg nivå fra 0 til 5.");
 return {originalTastingProfile:[...(previous?.originalTastingProfile||original)],tastingProfile:[...profile]};
}
