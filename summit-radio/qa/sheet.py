from PIL import Image
import glob,os,sys
def g(k,names): return [Image.open(max(glob.glob(f'qa/shots/{k}-*-{n}.png'),key=os.path.getmtime)).convert('RGB') for n in names]
a=[i.resize((460,995)) for i in g('phone',['title','lesson','desk','ideas','marked','after'])]
s=Image.new('RGB',(3*468,1998)); [s.paste(i,((k%3)*468,(k//3)*1003)) for k,i in enumerate(a)]; s.save('qa/shots/_a.jpg',quality=90)
b=[i.resize((950,567)) for i in g('desk',['lesson','ruler'])]+[i.resize((950,439)) for i in g('land',['title','marked'])]
s=Image.new('RGB',(1908,1020)); [s.paste(i,((k%2)*958,(k//2)*575)) for k,i in enumerate(b)]; s.save('qa/shots/_b.jpg',quality=90)
