"""Store the daylight color bands in glTF vertex colors for ordinary game viewers."""
import json
import struct
import numpy as np
from mathutils import Matrix, Quaternion, Vector

source=glb.read_bytes()
header_size=struct.unpack_from("<I",source,12)[0]
data=json.loads(source[20:20+header_size])
binary=bytearray(source[28+header_size:28+header_size+data["buffers"][0]["byteLength"]])
light=np.array([-.68,.95,.85])
light /= np.linalg.norm(light)


def bake(index,parent):
    node=data["nodes"][index]
    if "matrix" in node:
        matrix=Matrix(np.array(node["matrix"]).reshape(4,4).T.tolist())
    else:
        x,y,z,w=node.get("rotation",[0,0,0,1])
        matrix=Matrix.LocRotScale(Vector(node.get("translation",[0,0,0])),Quaternion((w,x,y,z)),
                                  Vector(node.get("scale",[1,1,1])))
    world=parent@matrix
    if "mesh" in node:
        normal_matrix=np.array(world.to_3x3().inverted_safe().transposed())
        for prim in data["meshes"][node["mesh"]]["primitives"]:
            attr=prim["attributes"]
            acc=data["accessors"][attr["NORMAL"]]
            view=data["bufferViews"][acc["bufferView"]]
            assert acc["type"]=="VEC3" and acc["componentType"]==5126
            start=view.get("byteOffset",0)+acc.get("byteOffset",0)
            normals=np.ndarray((acc["count"],3),"<f4",buffer=binary,offset=start,
                               strides=(view.get("byteStride",12),4)).astype(float)@normal_matrix.T
            normals/=np.maximum(1e-8,np.linalg.norm(normals,axis=1,keepdims=True))
            dot=normals@light
            values=np.where(dot<-.17,.59,np.where(dot<.32,.80,1.0))
            # A mild cool bias in the ink shadow, matching the local portrait.
            color=np.ones((len(dot),4),dtype=np.uint8)*255
            for i,scale in enumerate([1.01,.98,1.06]):
                color[:,i]=np.rint(np.minimum(1,values*scale)*255).astype(np.uint8)
            binary.extend(bytes((-len(binary))%4))
            attr["COLOR_0"]=len(data["accessors"])
            data["accessors"].append({"bufferView":len(data["bufferViews"]),"componentType":5121,
                                      "count":len(color),"type":"VEC4","normalized":True})
            data["bufferViews"].append({"buffer":0,"byteOffset":len(binary),"byteLength":color.nbytes,
                                        "target":34962})
            binary.extend(color.tobytes())
    for child in node.get("children",[]):
        bake(child,world)


for root in data["scenes"][data.get("scene",0)]["nodes"]:
    bake(root,Matrix.Identity(4))
for material in data["materials"]:
    material.setdefault("extensions",{})["KHR_materials_unlit"]={}
extensions=data.setdefault("extensionsUsed",[])
if "KHR_materials_unlit" not in extensions:
    extensions.append("KHR_materials_unlit")
data["buffers"][0]["byteLength"]=len(binary)
encoded=json.dumps(data,separators=(",",":")).encode()
encoded+=b" "*((-len(encoded))%4)
binary.extend(bytes((-len(binary))%4))
glb.write_bytes(struct.pack("<4sIIII",b"glTF",2,28+len(encoded)+len(binary),len(encoded),0x4E4F534A)
                +encoded+struct.pack("<II",len(binary),0x004E4942)+binary)
