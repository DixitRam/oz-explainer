#!/usr/bin/env python3
"""Every oz-flat part and tsvg:charts on one short film: the reference for references/components.md.
Usage: python3 make.py <out-dir>   then   tsvg check <out-dir>/demo.tsvg   (render / make as usual)"""
import os, shutil, sys
HERE = os.path.dirname(os.path.abspath(__file__)); SKILL = os.path.dirname(os.path.dirname(HERE))
OZ_LIB = os.path.join(SKILL, "assets", "tsvg", "oz-flat.tsvgl")   # absolute: the TSVG CLI won't read above the film's folder
out = sys.argv[1] if len(sys.argv) > 1 else "oz-flat-demo"
os.makedirs(os.path.join(out, "fonts"), exist_ok=True)
shutil.copy(os.path.join(SKILL, "themes", "oizom", "fonts", "Montserrat.ttf"), os.path.join(out, "fonts"))
DOC = """<tsvg version="0.14" title="oz-flat demo" font="Montserrat">
  <import src="{OZ_LIB}" as="oz"/>
  <import src="tsvg:charts" as="c"/>
  <layouts><layout id="landscape" w="1920" h="1080"/></layouts>
  <assets><font family="Montserrat" src="fonts/Montserrat.ttf"/></assets>
  <timeline in="none">
    <scene id="flow" dur="6">
      <oz:tile x="420" y="420" size="170" glyph="PM" name="Sensor" kicker="Station" at="0.2" hl="=oz:on(0.6, 2.4)"/>
      <oz:link x1="505" y1="420" x2="835" y2="420" bend="n" at="1" flow="1"/>
      <oz:tile x="960" y="420" size="170" glyph="GW" name="Gateway" kicker="Edge" at="0.8" hl="=oz:on(2.4, 4)"/>
      <oz:link x1="1045" y1="420" x2="1415" y2="260" bend="h" at="1.6" dot="1.4"/>
      <oz:link x1="1045" y1="420" x2="1415" y2="600" bend="h" at="1.9"/>
      <oz:tile x="1500" y="260" size="150" glyph="DB" name="Database" at="1.6" grad="neutral" hl="=oz:on(4, 6)"/>
      <oz:tile x="1500" y="600" size="150" glyph="AL" name="Alerts" at="1.9" grad="warm"/>
      <oz:focus x="960" y="462" w="200" h="256" at="2.4"/>
      <oz:label x="1240" y="760" kicker="every 60 s" name="PM2.5, PM10, NO₂" tx="1045" ty="470" at="3"/>
    </scene>
    <scene id="charts" dur="6">
      <grid x="960" y="440" ax="0.5" ay="0.5" cols="2" gap="40">
        <oz:card kicker="Hourly PM2.5 · µg/m³" title="Rises after 6 pm" w="820" at="0.2">
          <c:line values="38, 41, 47, 62, 88, 104, 97" labels="2 pm | 3 | 4 | 5 | 6 | 7 | 8 pm" w="756" h="380" at="0.5"/>
          <oz:source text="Source: example data"/>
        </oz:card>
        <oz:card kicker="Share of hours by category" title="Mostly moderate" w="820" at="0.4">
          <c:hbars values="22, 51, 19, 8" labels="Good | Moderate | Poor | Severe" colors="#00B050, #FFFF00, #FF9900, #C00000" suffix="%" w="756" h="380" labelw="220" at="0.7"/>
          <oz:source text="Source: example data"/>
        </oz:card>
      </grid>
    </scene>
    <scene id="lists" dur="6">
      <oz:rows x="200" y="200" w="760" at="0.2" marks="1e9, 2.0, 1e9, 1e9" items="PM2.5 :: 182 µg/m³ :: bad | PM10 :: 96 µg/m³ :: warn | NO₂ :: 31 ppb :: ok | O₃ :: 18 ppb :: ok"/>
      <oz:stat x="1420" y="300" kicker="AQI today" to="232" source="CPCB method, highest sub-index" at="0.5"/>
      <oz:slider x="1160" y="640" w="520" min="0" max="500" value="232" kicker="On the 0–500 scale" at="1"/>
      <oz:chip x="1420" y="780" text="Poor" kind="bad" at="2"/>
      <oz:steps x="960" y="900" w="1500" items="Measure | Sub-index | Highest | Category" marks="0.5, 1.8, 3.1, 4.4"/>
    </scene>
    <scene id="code" dur="5">
      <oz:code x="160" y="200" w="980" title="api/aqi/compute.ts:41" mark="1" lines="const subs = pollutants.map(subIndex) | const aqi = Math.max(...subs) :: hl | return category(aqi)"/>
      <oz:legend x="160" y="640" items="Good :: #00B050 | Satisfactory :: #92D050 | Moderate :: #FFFF00 | Poor :: #FF9900"/>
      <c:bars values="114, 232, 75" labels="PM10 | PM2.5 | NO₂" w="560" h="420" x="1550" y="420" at="0.6"/>
    </scene>
    <scene id="end" dur="4">
      <oz:sum x="960" y="440" text="The AQI is the [worst pollutant](), not the average." source="CPCB National AQI, 2014"/>
    </scene>
  </timeline>
</tsvg>
"""
open(os.path.join(out, "demo.tsvg"), "w").write(DOC.replace("{OZ_LIB}", OZ_LIB))
print(os.path.join(out, "demo.tsvg"))
