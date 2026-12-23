# Fonts

Self-hosted so that builds need no network access. Both families are licensed under the
[SIL Open Font License 1.1](https://openfontlicense.org).

- `barlow-semi-condensed-*-latin.woff2`: [Barlow Semi Condensed](https://fonts.google.com/specimen/Barlow+Semi+Condensed), Latin subset.
- `noto-serif-sc-600-almanac.woff2`: [Noto Serif SC](https://fonts.google.com/noto/specimen/Noto+Serif+SC), reduced to the
  characters the clock and the almanac can show. Anything else falls back to the system's Song face.

Characters in the Noto subset, which cover every lunar date from 1950 to 2100:

```
一丁七三上下丑丙乙九二五亥兔八六冬凌初十午卯四壬子宜寅己巳年庚廿忌戊戌日时晚晨月未正牛狗猪猴甲申癸羊腊虎蛇辛辰酉闰马鸡鼠龙
```

To extend it, append `&text=<characters>` to the Google Fonts CSS URL and save the file it links to.
