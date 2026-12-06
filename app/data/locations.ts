export type AdminOption={code:string;name:string};
export const INDIA_STATES_AND_UTS=[
"Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chhattisgarh","Goa","Gujarat","Haryana","Himachal Pradesh","Jharkhand","Karnataka","Kerala","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal","Andaman and Nicobar Islands","Chandigarh","Dadra and Nagar Haveli and Daman and Diu","Delhi","Jammu and Kashmir","Ladakh","Lakshadweep","Puducherry"
] as const;
export const LOCAL_ADMIN_HIERARCHY:Record<string,Record<string,Record<string,string[]>>>={
 "Andhra Pradesh":{
  "Guntur":{"Pedakakani":["Pedakakani"]},
  "Krishna":{"Gannavaram":["Gannavaram"]},
  "West Godavari":{"Dwarakatirumala":["Dwarakatirumala"]},
  "NTR":{"Mylavaram":["Mylavaram"]}
 },
 "Telangana":{"Rangareddy":{"Shadnagar":["Shadnagar"]}}
};
export const SAMPLE_PARCEL={state:"Andhra Pradesh",district:"Guntur",mandal:"Pedakakani",village:"Pedakakani",surveyNumber:"142/2A",acres:4.2,center:{lat:16.3906,lon:80.5144},coordinates:[[80.5128,16.3915],[80.5154,16.3912],[80.5151,16.3897],[80.5126,16.3899],[80.5128,16.3915]] as [number,number][]};
