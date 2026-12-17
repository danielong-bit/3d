import * as THREE from 'three'

// These temporary plates sample the unmodified reference textures directly.
// Each contour uses pixel coordinates from the source (top left origin).
function cutout(
  source: THREE.Texture,
  [x, y, w, h]: [number, number, number, number],
  height: number,
  outline: string,
) {
  const map = source.clone()
  const { width, height: imageHeight } = source.image as HTMLImageElement
  map.colorSpace = THREE.SRGBColorSpace
  map.repeat.set(w / width, h / imageHeight)
  map.offset.set(x / width, 1 - (y + h) / imageHeight)
  map.needsUpdate = true

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, w, h)
  ctx.translate(-x, -y)
  ctx.fillStyle = '#fff'
  ctx.fill(new Path2D(outline), 'evenodd')
  const alphaMap = new THREE.CanvasTexture(canvas)
  const material = new THREE.MeshBasicMaterial({
    map, alphaMap, alphaTest: 0.45, side: THREE.DoubleSide, toneMapped: false,
  })
  return new THREE.Mesh(new THREE.PlaneGeometry(height * w / h, height), material)
}

export function plates(three: THREE.Texture, four: THREE.Texture) {
  const paper = cutout(three, [1232, 214, 308, 668], 1.82, `
    M 1351 222 Q 1358 212 1375 217 Q 1404 216 1406 259
    L 1410 279 L 1406 276 Q 1404 283 1397 289 L 1400 279
    L 1392 292 L 1397 314 L 1407 310 L 1415 326 L 1448 339
    Q 1455 342 1469 384 L 1477 393 L 1484 417 L 1505 457
    L 1503 464 L 1536 538 L 1534 550 L 1529 554 L 1535 651
    L 1531 634 L 1526 554 L 1506 566 L 1509 588 L 1504 567
    L 1492 571 Q 1502 603 1485 613 L 1473 620 L 1479 613 L 1469 621
    L 1488 701 L 1488 693 L 1504 787 L 1501 781 L 1520 862
    Q 1525 877 1499 877 L 1462 874 Q 1425 881 1394 878
    Q 1360 875 1340 881 L 1297 876 L 1236 879 L 1250 869
    L 1280 862 L 1295 755 L 1291 763 L 1304 669 L 1298 691
    L 1310 638 L 1311 602 L 1304 612 L 1303 632 L 1300 602
    L 1296 620 L 1296 613 L 1292 610 L 1293 618 L 1298 623
    L 1282 620 L 1280 639 L 1283 643 L 1288 712 L 1283 713
    L 1280 676 L 1281 714 L 1275 714 L 1277 676 L 1273 712
    L 1270 712 L 1277 643 L 1275 640 L 1278 619 L 1274 615
    L 1271 641 L 1266 630 L 1272 606 L 1275 578 L 1263 573
    L 1265 592 L 1261 573 L 1253 570 L 1251 638 L 1250 570
    L 1246 566 L 1281 454 L 1274 462 L 1286 444 L 1306 392
    L 1302 394 L 1318 357 L 1347 339 L 1355 326 L 1363 321
    L 1360 311 Q 1348 307 1334 282 L 1340 312 L 1334 298
    L 1330 274 L 1330 286 Q 1320 236 1351 222 Z
    M 1466 578 L 1470 575 L 1475 601 L 1468 611 Z
  `)

  const cat = cutout(three, [92, 584, 584, 568], 0.48, `
    M 496 665 Q 489 585 503 587 Q 517 588 550 625 Q 577 620 609 627
    C 622 621 660 584 672 589 Q 676 595 662 636 L 654 668
    Q 680 701 658 742 Q 645 759 608 770 L 614 786 L 611 800
    C 627 800 628 834 600 828 Q 585 878 551 914 Q 534 970 539 1012
    Q 572 1003 571 1042 Q 571 1083 540 1082 L 470 1084
    Q 449 1114 391 1116 C 293 1130 99 1154 96 1090
    Q 99 1064 164 1056 Q 133 998 138 937 L 133 944
    Q 135 895 163 868 L 155 870 Q 174 809 205 773 L 198 775
    Q 248 696 326 672 L 317 670 Q 382 642 471 701 L 485 695
    L 494 675 L 487 680 Z
    M 489 973 Q 501 1018 496 1034 L 488 1030 Z
  `)

  // Inner contours retain the open space between the cords and bracelet.
  const hand = cutout(four, [1632, 812, 1088, 718], 1, `
    M 1649 1530 C 1606 1357 1676 1258 1784 1227
    Q 1777 1205 1789 1179 Q 1784 1162 1794 1157
    C 1801 1075 1803 1010 1837 954 Q 1817 923 1849 918
    L 1896 850 Q 1904 840 1916 838 L 2036 816 Q 2065 810 2085 836
    Q 2104 832 2118 853 Q 2228 990 2296 1023 Q 2312 1016 2326 1025
    Q 2348 1026 2355 1059 L 2382 1078 Q 2417 1069 2442 1081
    L 2592 1155 Q 2611 1163 2623 1182 L 2720 1235 L 2720 1530
    L 2453 1530 Q 2316 1463 2270 1390 L 2273 1355
    Q 2262 1305 2282 1264 L 2285 1215 L 2278 1209
    Q 2269 1216 2248 1216 L 2246 1229 Q 2260 1239 2246 1247
    L 2245 1256 L 2239 1257 L 2238 1247 Q 2225 1238 2239 1227
    L 2240 1216 Q 2216 1201 2220 1153 L 2196 1140
    Q 2148 1128 2120 1093 Q 2057 1078 2010 1049
    Q 2020 1103 2023 1162 Q 2032 1169 2029 1182
    Q 2042 1209 2034 1246 Q 2221 1338 2192 1530 Z
    M 1807 1182 Q 1814 1166 1805 1157 Q 1815 1025 1834 986
    Q 1847 1004 1878 980 L 1896 1030 Q 1910 1057 1930 1026
    Q 1939 1040 1955 1045 Q 1956 1062 1994 1075 L 2001 1071
    Q 2007 1112 2011 1161 Q 2001 1171 2008 1187
    Q 1953 1174 1882 1173 L 1879 1162 L 1876 1173 Q 1835 1173 1807 1182 Z
    M 2234 1166 L 2272 1202 Q 2237 1214 2234 1166 Z
  `)
  return { paper, cat, hand }
}
