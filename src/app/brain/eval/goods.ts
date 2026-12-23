/* Goods as a real shop's Excel names them, asked for the way people say them. None of these names is in a pack.
   Each line: question | the item meant | quantity or price said, if any. */
import type { ShopTypeId } from "../../data/types.ts";

export const GOODS: { shop: ShopTypeId; names: string[]; ask: string }[] = [
  {
    shop: "stationery",
    names: ["Pilot V5 Pen", "Camlin Geometry Box", "A4 Paper Ream", "Fevicol MR 100g", "Classmate Notebook 200 pages", "Reynolds 045 Blue", "Apsara Pencil 2B (10 pcs)", "Casio FX-991EX", "Doms Colour Set 24", "Chart Paper White", "Cello Tape 1 inch", "Natraj 621 HB", "Kangaro No.10 Stapler", "Sketch Pen 12 Shades", "USB-C Cable 1m", "Gel Pen 0.5 mm", "Bill Book Duplicate", "Cash Box Small"],
    ask: `
pilot v5 kitne bache hain | Pilot V5 Pen
v5 pen ka rate | Pilot V5 Pen
a4 paper kitna bacha | A4 Paper Ream
fevicol ka rate | Fevicol MR 100g
200 page notebook kitni hain | Classmate Notebook 200 pages
reynolds 045 kitne bache | Reynolds 045 Blue
2b pencil ka rate | Apsara Pencil 2B (10 pcs)
fx 991 ka price | Casio FX-991EX
casio calculator hai kya | Casio FX-991EX
natraj 621 kitni hai | Natraj 621 HB
no 10 stapler ka rate | Kangaro No.10 Stapler
sketch pen kitne bache | Sketch Pen 12 Shades
gel pen 0.5 ka rate | Gel Pen 0.5 mm
10 pilot v5 aaye | Pilot V5 Pen | 10
pilot v5 12 bache hain | Pilot V5 Pen | 12
pilot v5 ka rate 70 kar do | Pilot V5 Pen | 70
bill book kitni bachi | Bill Book Duplicate
cash box ka rate | Cash Box Small
पायलट पेन कितने बचे हैं | Pilot V5 Pen
how many geometry boxes are left | Camlin Geometry Box`,
  },
  {
    shop: "mobile",
    names: ["Boat Airdopes 141", "Mi 10000mAh Power Bank", "Type-C Cable 1.5m", "Samsung 25W Charger", "Redmi 12 Back Cover", "iPhone 13 Tempered Glass", "Sandisk 32GB Pendrive", "Sandisk 64GB Pendrive", "Realme Buds 2", "Vivo Y21 Display", "OTG Adapter", "AUX Cable"],
    ask: `
airdopes kitne bache | Boat Airdopes 141
boat 141 ka rate | Boat Airdopes 141
power bank kitne hain | Mi 10000mAh Power Bank
10000 mah power bank ka rate | Mi 10000mAh Power Bank
type c cable kitni bachi | Type-C Cable 1.5m
25w charger ka price | Samsung 25W Charger
redmi 12 cover hai kya | Redmi 12 Back Cover
iphone 13 glass kitne hain | iPhone 13 Tempered Glass
32 gb pendrive ka rate | Sandisk 32GB Pendrive
64gb pendrive kitni bachi | Sandisk 64GB Pendrive
buds 2 ka daam | Realme Buds 2
y21 display kitne hain | Vivo Y21 Display
5 otg adapter aaye | OTG Adapter | 5
aux cable khatam | AUX Cable
2 iphone 13 glass bike | iPhone 13 Tempered Glass | 2`,
  },
  {
    shop: "hardware",
    names: ["Asian Paints Apex 1L White", "Asian Paints Apex 4L White", "PVC Pipe 1/2 inch", "PVC Pipe 3/4 inch", "Fevikwik 0.5g", "Havells MCB 16A", "Havells MCB 32A", "Anchor Roma Switch 6A", "Wood Screw 8x32 (100 pcs)", "Drill Bit 6mm", "Drill Bit 8mm", "Ceiling Fan 48 inch Usha", "Birla White Putty 20kg"],
    ask: `
apex 4 litre ka rate | Asian Paints Apex 4L White
half inch pvc pipe kitne hain | PVC Pipe 1/2 inch
3/4 inch pipe ka rate | PVC Pipe 3/4 inch
fevikwik kitne bache | Fevikwik 0.5g
32a mcb ka price | Havells MCB 32A
16 a mcb kitne hain | Havells MCB 16A
roma switch kitne bache | Anchor Roma Switch 6A
8x32 screw hai kya | Wood Screw 8x32 (100 pcs)
drill bit 8 mm kitne hain | Drill Bit 8mm
usha fan ka rate | Ceiling Fan 48 inch Usha
birla putty kitni bachi | Birla White Putty 20kg
4 birla putty aayi | Birla White Putty 20kg | 4
बिरला पुट्टी का रेट | Birla White Putty 20kg`,
  },
  {
    shop: "medical",
    names: ["Dolo 650 Tab", "Crocin 650 Advance", "Volini Spray 40g", "Vicks Vaporub 10ml", "Vicks Inhaler", "ORS Orange 21g", "Zincovit Tab", "Combiflam", "Whisper Ultra XL 7s", "Pampers M 20", "Pampers L 18", "Accu-Chek Strips 50"],
    ask: `
dolo kitni bachi hai | Dolo 650 Tab
dolo 650 ka rate | Dolo 650 Tab
crocin 650 hai kya | Crocin 650 Advance
volini kitne bache | Volini Spray 40g
vicks inhaler ka price | Vicks Inhaler
orange ors kitne hain | ORS Orange 21g
combiflam khatam ho gayi | Combiflam
whisper xl ka rate | Whisper Ultra XL 7s
pampers large hai kya | Pampers L 18
pampers m ka rate | Pampers M 20
accu chek strips kitni bachi | Accu-Chek Strips 50
डोलो 650 कितनी बची है | Dolo 650 Tab
20 dolo 650 aayi | Dolo 650 Tab | 20
ડોલો કેટલી બચી | Dolo 650 Tab`,
  },
  {
    shop: "general",
    names: ["Men T-Shirt XL Black", "Men T-Shirt M White", "Cotton Saree Red", "Kids Frock 2-3 yr", "Bata Slipper 8 No", "Bata Slipper 9 No", "School Bag Blue", "Umbrella 3 Fold", "Steel Bottle 1L Milton", "Pressure Cooker 5L Prestige", "Baby Blanket Pink", "Raincoat L"],
    ask: `
xl t shirt kitni hain | Men T-Shirt XL Black
white t-shirt ka rate | Men T-Shirt M White
saree kitni bachi | Cotton Saree Red
frock ka rate | Kids Frock 2-3 yr
8 number slipper hai kya | Bata Slipper 8 No
bata slipper 9 no kitne bache | Bata Slipper 9 No
school bag kitne hain | School Bag Blue
chhata nahi umbrella ka rate | Umbrella 3 Fold
milton bottle kitni bachi | Steel Bottle 1L Milton
5 litre cooker ka price | Pressure Cooker 5L Prestige
raincoat khatam | Raincoat L
2 saree bikin | Cotton Saree Red | 2
लाल साड़ी कितनी बची है | Cotton Saree Red`,
  },
  {
    shop: "kirana",
    names: ["Medimix Soap 75g", "Bingo Mad Angles 10rs", "7Up 250 ml", "Good Day Cashew 100g", "Chakki Fresh Atta 10kg", "Wagh Bakri Tea 500g", "Sundrop Oil 1L", "Everest Meat Masala 100g", "Tata Sampann Haldi 200g", "Whisper Choice 6s", "Surf Matic Liquid 1L", "Vim Bar Rs 10", "Kismi Toffee", "50-50 Maska Chaska", "Hide & Seek 100g"],
    ask: `
medimix kitne bache | Medimix Soap 75g
mad angles ka rate | Bingo Mad Angles 10rs
7up kitni bachi | 7Up 250 ml
7 up ka rate | 7Up 250 ml
good day cashew hai kya | Good Day Cashew 100g
10 kilo chakki atta ka rate | Chakki Fresh Atta 10kg
wagh bakri kitni bachi | Wagh Bakri Tea 500g
sundrop ka daam | Sundrop Oil 1L
meat masala khatam | Everest Meat Masala 100g
tata haldi kitni hai | Tata Sampann Haldi 200g
surf matic ka rate | Surf Matic Liquid 1L
10 rupaye wala vim bar kitne hain | Vim Bar Rs 10
50 50 biscuit ka rate | 50-50 Maska Chaska
hide and seek kitne bache | Hide & Seek 100g
24 medimix aaye | Medimix Soap 75g | 24
sharma ji ko 2 medimix udhaar | Medimix Soap 75g | 2
वाघ बकरी चाय कितनी बची है | Wagh Bakri Tea 500g
વાઘ બકરી ચા કેટલી છે | Wagh Bakri Tea 500g
मेडिमिक्स किती शिल्लक आहेत | Medimix Soap 75g`,
  },
];
