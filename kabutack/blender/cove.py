"""Keep the near end of a large orthographic sweep evenly lit."""
def extend(stage):
    mat=stage.data.materials[0]
    nt=mat.node_tree
    if 'Fill the near floor' in nt.nodes:return
    def node(kind,x,y):
        n=nt.nodes.new('ShaderNode'+kind);n.location=(x,y)
        return n
    tex=node('TexCoord',-960,800)
    xyz=node('SeparateXYZ',-740,800)
    fade=node('MapRange',-510,800)
    fade.name='Fill the near floor'
    fade.inputs[1].default_value=-1.15;fade.inputs[2].default_value=-2.47
    fade.interpolation_type='SMOOTHSTEP'
    rays=node('LightPath',-540,1160)
    mask=node('Math',-265,800);mask.operation='MULTIPLY'
    lit=node('Emission',-245,570);lit.inputs[0].default_value=(1.64,1.85,2.1,1)
    blend=node('MixShader',32,685)
    link=nt.links.new
    output=next(n for n in nt.nodes if n.type=='OUTPUT_MATERIAL')
    original=output.inputs[0].links[0].from_socket
    link(tex.outputs['Object'],xyz.inputs[0])
    link(xyz.outputs['Y'],fade.inputs[0])
    link(fade.outputs[0],mask.inputs[0])
    link(rays.outputs[0],mask.inputs[1])
    link(mask.outputs[0],blend.inputs[0])
    link(original,blend.inputs[1])
    link(lit.outputs[0],blend.inputs[2])
    link(blend.outputs[0],output.inputs[0])

def soften_backdrop(stage):
    """Keep a light glove readable when a full orbit passes a strip light."""
    tree=stage.data.materials[0].node_tree
    if tree.nodes.get('Rear sweep'):return
    def node(kind,x,y):
        ob=tree.nodes.new('ShaderNode'+kind)
        ob.location=(x,y)
        return ob
    tex=node('TexCoord',-850,-400)
    xyz=node('SeparateXYZ',-620,-400)
    fade=node('MapRange',-400,-420)
    fade.name='Rear sweep'
    fade.inputs[1].default_value=1.0
    fade.inputs[2].default_value=3.6
    fade.interpolation_type='SMOOTHSTEP'
    ray=node('LightPath',-400,-20)
    mask=node('Math',-140,-240)
    mask.operation='MULTIPLY'
    grad=node('MapRange',-130,-590)
    grad.inputs[1].default_value=0.
    grad.inputs[2].default_value=2.25
    grad.inputs[3].default_value=1.65
    grad.inputs[4].default_value=.84
    lit=node('Emission',100,-450)
    lit.inputs[0].default_value=(.81,.93,1.1,1)
    blend=node('MixShader',450,430)
    link=tree.links.new
    output=next(n for n in tree.nodes if n.type=='OUTPUT_MATERIAL')
    original=output.inputs[0].links[0].from_socket
    output.location=(700,430)
    link(tex.outputs['Object'],xyz.inputs[0])
    link(xyz.outputs['Y'],fade.inputs[0])
    link(xyz.outputs['Z'],grad.inputs[0])
    link(grad.outputs[0],lit.inputs[1])
    link(ray.outputs[0],mask.inputs[0])
    link(fade.outputs[0],mask.inputs[1])
    link(mask.outputs[0],blend.inputs[0])
    link(original,blend.inputs[1])
    link(lit.outputs[0],blend.inputs[2])
    link(blend.outputs[0],output.inputs[0])
