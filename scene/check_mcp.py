"""Verify the actual STDIO MCP -> Blender connection without an LLM/API key."""
import asyncio, json, os, sys
from pathlib import Path
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

async def main():
    exe=Path.home()/'.local/bin/blender-mcp.exe'
    params=StdioServerParameters(command=str(exe),env={**os.environ,'DISABLE_TELEMETRY':'true','BLENDER_HOST':'127.0.0.1'})
    async with stdio_client(params) as (reader,writer):
        async with ClientSession(reader,writer) as session:
            await session.initialize()
            ts=await session.list_tools()
            print('MCP tool count:',len(ts.tools))
            if '--reload' in sys.argv:
                path=str(Path(__file__).resolve().parents[1]/'output/windward_sanctuary.blend')
                r=await session.call_tool('execute_blender_code',{'code':f"import bpy; bpy.ops.wm.open_mainfile(filepath={path!r}); print('RELOADED')"})
                if r.isError:raise RuntimeError('Reload failed')
            info=await session.call_tool('get_scene_info',{'user_prompt':''})
            print('SCENE_INFO:',info.model_dump_json()[:2500])
            result=await session.call_tool('execute_blender_code',{'code':"import bpy; bpy.context.scene['mcp_connection_verified'] = True; print('MCP_WRITE_OK', len(bpy.context.scene.objects))"})
            print('WRITE_CHECK:',result.model_dump_json()[:1000])
            for r in [info,result]:
                if r.isError or any('Error' in getattr(c,'text','') for c in r.content): raise RuntimeError('MCP verification failed')
    print('MCP_END_TO_END_OK')

if __name__=='__main__':asyncio.run(main())
