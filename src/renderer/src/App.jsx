import React, { useEffect, useState } from 'react'
import { useDeviceStore } from './store/DeviceStore'


const mmToDots = (mm, dpi = 203) => Math.round((mm / 25.4) * dpi)
const mmToPx = (mm ,Screendpi = 96) => (mm / 25.4) * Screendpi

export default function App() {
  const {devices,setDevices}=useDeviceStore();
  const [deviceName,setDeviceName]=useState('');
  const [deviceInfo,setDeviceInfo]=useState({})

    const fetchDevices = async () => {
    try {
      const dev = await window.api.getDevices()
      console.log(dev)
      setDevices(dev)
    } catch (err) {
      console.error('Error fetching devices:', err)
    }
  }
  useEffect(()=>{
    fetchDevices()
  },[])
  useEffect(()=>{
    if(devices.length===0) return;
  const printer = devices.find((device) => {
  return device.interfaceClasses.includes(7);
});
  console.log(name);
  setDeviceInfo(printer ? { vid: printer.vendorId, pid: printer.productId } : {})
     setDeviceName(printer?.deviceName || 'No device found')
   
     
    
  },[devices])
  return (
    <button  onClick={ async ()=>{
      const data={deviceInfo}
    const res = await window.api.print(data)
    console.log(res);
    
    }}>print </button>
  
  )
}
