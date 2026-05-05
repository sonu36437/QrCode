import { create } from "zustand";

export const useDeviceStore= create((set)=>{
    return {
    devices:[],
    setDevices:(devices)=>{
        set({devices})  
    }
}
})