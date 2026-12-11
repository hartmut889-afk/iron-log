# 把居家動作的 png 轉成 App 用的 WebP（600×800）。用法：python3 scripts/home-art-webp.py id1 id2 ...
import sys
from PIL import Image
for i in sys.argv[1:]:
    Image.open(f'img/src/{i}.png').convert('RGB').resize((600,800),Image.LANCZOS).save(f'img/{i}.webp','WEBP',quality=80,method=6)
    for f in 'ab':
        Image.open(f'img/motion/src/{i}-{f}.png').convert('RGB').resize((600,800),Image.LANCZOS).save(f'img/motion/{i}-{f}.webp','WEBP',quality=80,method=6)
    print('webp', i)
