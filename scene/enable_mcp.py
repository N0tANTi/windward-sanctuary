"""Enable the installed community add-on and save local Blender preferences."""
import bpy, addon_utils, os
os.environ['DISABLE_TELEMETRY']='true'
addon_utils.enable('blender_mcp', default_set=True, persistent=True)
prefs=bpy.context.preferences.addons['blender_mcp'].preferences
prefs.telemetry_consent=False
bpy.context.scene.blendermcp_auto_start_server=True
bpy.ops.wm.save_userpref()
print('BLENDER_MCP_ENABLED; TELEMETRY_DISABLED')
