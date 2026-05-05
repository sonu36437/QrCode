import { app, shell, BrowserWindow, ipcMain } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'

import { usb, useUsbDkBackend, findByIds, OutEndpoint } from 'usb';
import os from 'os'

os.platform() === 'win32' && useUsbDkBackend();

let mainWindow;

async function getProductName(device) {
  return new Promise((resolve) => {
    if (device.deviceDescriptor.iProduct === 0) {
      return resolve('Unknown Device')
    }
    device.getStringDescriptor(device.deviceDescriptor.iProduct, (err, name) => {
      resolve(err ? 'Unknown Device' : name)
    })
  })
}

async function getDeviceDetails(device) {
  try {
    device.open()

    const deviceName = await getProductName(device)

    const details = {
      vendorId: device.deviceDescriptor.idVendor,
      productId: device.deviceDescriptor.idProduct,
      deviceName,
      interfaceClasses: device.interfaces?.map((iface) => iface.descriptor.bInterfaceClass) ?? []
    }
console.log(details);

    device.close()
    return details
  } catch (err) {
    try { device.close() } catch {}
    return {
      vendorId: device.deviceDescriptor.idVendor,
      productId: device.deviceDescriptor.idProduct,
      deviceName: 'Unknown Device',
      interfaceClasses: []
    }
  }
}


function setupPrint() {
  ipcMain.handle('print', async (_,data) => {                        
    const { value, name, quantity, labelWidth, labelHeight, deviceInfo ,increment,perCopy,barcodeX ,barcodeY, barcodeW, barcodeH, TextX, TextY,TextSize,Bold} = data;
    console.log(data);

const command = [
  'SIZE 50 mm,30 mm',
  'CLS',
  'QRCODE 10,10,H,5,A,0,"beatly.qzz.io"',
  'PRINT 1,1'
];
console.log(command);


    try {
      const printer = findByIds(deviceInfo.vid, deviceInfo.pid);
      console.log(printer);
      
      if (!printer) throw new Error('Printer not found');

      printer.open();
      printer.interfaces[0].claim();

      const outEndpoint = printer.interfaces[0].endpoints.find(
        e => e.direction === 'out'
      ) 

      if (!outEndpoint) throw new Error('No OUT endpoint found');

      outEndpoint.transferType = 2;

      return await new Promise((resolve) => {
        outEndpoint.transfer(Buffer.from(command.join('\r\n')), (_err) => {
          printer.close();
          if (_err) {
            console.log("error");
            
            resolve({ printed: false, message: 'Transfer failed', err: _err.message });
          } else {
            resolve({ printed: true, message: 'Print job sent successfully.' });
          }
        });
      });

    } catch (err) {
      console.log(err);
      
      return { printed: false, message: 'Failed to print. Please check the printer connection.', err: err.message };
    }
  });
}

function createWindow() {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // IPC test
  ipcMain.on('ping', () => console.log('pong'))
  ipcMain.handle('get-devices', async () => {
    const devices = usb.getDeviceList();
    const deviceDetails = await Promise.all(devices.map(getDeviceDetails));
    return deviceDetails;
  });

  setupPrint();

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
