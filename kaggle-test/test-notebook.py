# Orin Kaggle pehla test — private notebook, GPU on, internet on
# save_notebook args: {request:{newTitle:"orin-gpu-test", text:<ye file>, language:"python",
#  kernelType:"script", isPrivate:true, enableGpu:true, enableTpu:false, enableInternet:true}}
import subprocess, time, os
print(subprocess.run(["nvidia-smi"], capture_output=True, text=True).stdout)
# Blender 5.2 EEVEE ek frame
t0 = time.time()
subprocess.run(["wget","-q","https://download.blender.org/release/Blender5.2/blender-5.2.0-linux-x64.tar.xz"], check=True)
subprocess.run("tar -xf blender-5.2.0-linux-x64.tar.xz", shell=True, check=True)
code = "import bpy;bpy.context.scene.render.engine='BLENDER_EEVEE';bpy.context.scene.render.filepath='/kaggle/working/frame.png';bpy.ops.render.render(write_still=True)"
r = subprocess.run(["./blender-5.2.0-linux-x64/blender","-b","--factory-startup","-noaudio","--python-expr",code], capture_output=True, text=True)
print(r.stdout[-3000:]); print(r.stderr[-3000:])
print("frame hai:", os.path.exists("/kaggle/working/frame.png"), "time sec:", round(time.time()-t0,1))
