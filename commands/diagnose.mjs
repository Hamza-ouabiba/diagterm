import si from "systeminformation";
import utl from "./util.mjs";

const diagnose = {}; // public scope

diagnose.getDiagnostics = async function () {
    const diskUsage = async function () {
        const disks = await si.fsSize();
        const disksUsage = [];
        disks.forEach((disk) => {  
            const percentUsed = (disk.used / disk.size) * 100;
            disksUsage.push({ ...disk, percentUsed });
        });
        return disksUsage;
    };
   const ramUsage = async function () {
        const mem = await si.mem();
        const percentUsed = (mem.used / mem.total) * 100;
        return { ...mem, percentUsed };
    };

    // show progress bar for disk and ram usage
    const ram = await ramUsage();
    const disks = await diskUsage();
    const percentRamFix = ram.percentUsed.toFixed(1);
    utl.drawProgressBar(percentRamFix, "ram 1");
    disks.forEach((disk) => {
        const percentDiskFix = disk.percentUsed.toFixed(1);
        utl.drawProgressBar(percentDiskFix, disk.fs);
    });

    if (ram.percentUsed <= 80) {
        utl.outputRed("The ram is too much used try to close some windows to free up the space");
    }
    disks.forEach((disk) => {
        const percentDiskFix = disk.percentUsed.toFixed(1);
        if (percentDiskFix <= 80 ) {
            utl.outputRed(`The disk ${disk.name} is too much used try to free up the space ASAP !`);
        }
    });
};

export default diagnose;