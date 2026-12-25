from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
import re, shutil

root = Path('node_modules/@fontsource')
source = root / 'noto-sans-sc'
output = Path('public/fonts')
output.mkdir(exist_ok=True, parents=True)
shutil.copyfile(source/'LICENSE',output/'noto-LICENSE.txt')
shutil.copyfile(root/'nunito/LICENSE',output/'nunito-LICENSE.txt')
shutil.copyfile(root/'nunito/files/nunito-latin-900-normal.woff2',output/'digits.woff2')
words = ''.join(p.read_text() for p in Path('src').glob('*.ts')) + Path('index.html').read_text() + '甑箅鋬黍稷匜甗鬲簠簋盥盉罍觚卣钺饪粱'
need = {ord(c) for c in words if ord(c)>127}

def pack(src,name):
    font=TTFont(src)
    chars = set(font.getBestCmap()).intersection(need)
    if not chars:
        return
    s=subset.Subsetter()
    s.populate(unicodes=chars)
    s.subset(font)
    font.flavor='woff2'
    font.save(output/(name+'.woff2'))
    need.difference_update(chars)
    return name

files=[pack(source/'files/noto-sans-sc-chinese-simplified-900-normal.woff2','han')]
for f in sorted((source/'files').glob('noto-sans-sc-[0-9]*-900-normal.woff2')):
    extra=pack(f, 'han'+str(len(files)))
    if extra: files.append(extra)
print('Missing', ''.join(chr(n) for n in sorted(need)))
with open('src/fonts.css','w') as sheet:
    for name in ['digits']+files:
        sheet.write('@font-face{font-family:'+name+';font-weight:900;src:url(/fonts/'+name+'.woff2);font-display:swap}\n')
    sheet.write(':root{--game:digits,'+','.join(files)+',"PingFang SC","Microsoft YaHei",sans-serif}\n')
