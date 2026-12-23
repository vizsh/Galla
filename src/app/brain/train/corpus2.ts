/* A second helping of phrasings, chosen for breadth: slang, synonyms and roundabout ways of asking.
   Same notation as corpus.ts. */
import type { IntentId } from "../nlu.ts";

export const MORE: Partial<Record<IntentId, string>> = {
  "sales.total": `
roughly/overall/altogether/in_all/- how_much/what business/money/turnover/income did_we_do/have_we_done/have_i_made/came/happened since_morning/till_now/today/yesterday/this_week/on_DAY/this_month
was/how_was/is today/yesterday/DAY/this_week/this_month good/bad/slow/busy/okay for_us/for_the_shop/-
galla/gulla/dhandha/bikri/kamai/vakra/dhando kaisa/kitna/kasa/kiti/kevo/ketlo raha/hai/chalu_hai/gaya/zala/thayo/chale_che aaj/kal/DAY_ko/is_hafte/-
subah_se/sakalpasun/savarthi/abhi_tak/aatapasun/atyar_sudhi/din_bhar/divasbhar/aakha_divas kitne_ka/kitna/kiti/ketlo/ketla_no dhandha/bikri/maal/dhanda/dhandho/vepar hua/bika/zala/thayo/vechayu/gaya
DAY_ko/DAY/DAYi/DAYe/kal/parso/us_din kaisa_raha/kitna_hua/bikri_kaisi_thi/kashi_hoti_vikri/kevu_hatu_vechan/dhanda_kasa_hota tha/thi/-
aaj/kal/is_mahine/ya_mahinyat/aa_mahine ki/chi/ni/- kul/total/ekun/ aamdani/aay/utpanna/aavak/jama/collection kitni/kiti/ketli/batao/sang/kaho -
kitna_kama_liya/kitna_ban_gaya/kitne_ka_dhandha_hua/kiti_paise_zale/ketla_rupiya_thaya/kitne_paise_bane aaj/kal/is_hafte/-`,
  "sales.item": `
any_idea/do_you_know/- how_many/how_much ITEM went/were_taken/did_customers_buy/moved/left_the_shop today/yesterday/this_week/on_DAY
kal/aaj/is_hafte/DAY_ko/kaal/kale/gaikale ITEM/ITEM_ke_kitne_packet kitni/kitne/kitna/kiti/ketli/ketla nikli/nikle/khapli/khapi/khapyu/gayi/uthi/bik_gayi/vikli_geli/vechai -/thi/thay
how_many_pages/kitne_page/kiti_pane/ketla_pana ITEM kiye/did_we_do/kele/karya/kiya aaj/today/kal/-
how_many ITEM did_we/did_i do/make/give/take/sell/clear today/yesterday/this_week`,
  "sales.top": `
sabse_zyada/saglyat_jast/sauthi_vadhare/most paisa/paise/money/kamai/profit/faayda kis/kashatun/shemathi/kaunse/which/from_which item/saman/cheez/maal/vastu/- se_aata/se_milta/yetat/yete/ave/comes hai/che/-
what/which_items/which_products/tell_me_what do_customers/do_people/does_everyone love/prefer/ask_for/like/buy/pick_up the_most/most/a_lot
tell_me/show_me/list items/things/products/goods customers_love_most/that_sell_well/that_fly_off_the_shelf/that_nobody_buys/that_are_not_moving/that_stay_on_the_shelf
konsi/kaunsi/kon_si/kai/konti/kayi chiz/cheez/cheezein/vastu/item/brand sabse_zyada/sabse_tez/hath_o_hath/fatafat/saglyat_jast/sauthi_vadhare/sauthi_jhadapthi bikti/khapte/khape/uthti/viktat/vechay/nikalti hai/che/-
wo/woh/ve/te/ti saman/maal/cheez/vastu batao/dikhao/sang/kaho jo_padha_rehta_hai/jo_pada_hai/jo_bikta_nahi/jo_koi_nahi_leta/je_viklat_nahi/je_vechatu_nathi/jo_atak_gaya -
sabse_bekar/sabse_thanda/sabse_garam/sabse_hit/sabse_faltu item/maal/saman kaunsa/batao/hai -
kiski/kis_cheez_ki/kashachi/sheni demand/maang/magni/maang zyada/sabse_zyada/jast/vadhare hai/ahe/che`,
  "sales.compare": `
is/are business/we/sales/things picking_up/slowing_down/growing/falling/dropping/improving/going_up/going_down or_not/or_slowing_down/these_days/this_month/-
dhandha/dhanda/dhandho/bikri/vikri/vechan badh_raha_hai/ghat_raha_hai/upar_hai/neeche_hai/var_ahe/khali_ahe/vadhyo/ghatyo/upar_che/niche_che/vadhla ya_neeche/ki_khali/ke_niche/ya_ghat_raha/pichle_mahine_se/-
pichle/pichhle/magchya/gaya hafte/mahine/athvadyachya/mahinyachya/athvadiya/mahina ke_hisaab_se/ke_mukable/chya_tulnet/peksha/karta/ki_tulna_me kaisa/kasa/kevu/kitna_farak/upar/var chal_raha/chalu_ahe/chale_che/hai/-
pehle_jaisa/pehle_se/purvi_peksha/pahela_karta dhandha/bikri/vikri/dhandho hai/kam/zyada/kami/ochho/jast ya_nahi/kya/hua/-
tarakki/pragati/growth/farak/fark/tafavat kitna/kitni/kiti/ketlo hua/hui/zali/che/hai is_mahine/is_hafte/-`,
  "stock.level": `
do_we/do_you/have_we still/- have/got/keep/stock any/some/enough/- ITEM left/with_us/right_now/for_today/-
i_think/looks_like we_are_low_on/we_have_less/is_there_enough ITEM can_you_check/check_it/check_please/-
kya/bhai/zara_dekho/dekh_ke_batao/- ITEM ki_kitni_botal/ke_kitne_dabbe/ki_kitni_bori/ke_kitne_katte/chya_kiti_gonya/ni_ketli_guni/ke_kitne_nag/kitna/kitni padi_hai/pade_hai/bachi_hai/baaki_hai/rakhi_hai/ahet/che/milega
ITEM milega/milegi/mil_jayega/milel/malshe/hoga_kya/hogi_kya/asel_ka/hashe/bacha_hoga -/kya/ka
ITEM kitna/kitni/kitne/kiti/ketlu bacha_hua_hai/reh_gaya/reh_gayi/rahila/rahile/rahyu/bakaya/godown_mein/andar/stock_madhe/godam_ma -/hai/che/ahe`,
  "stock.low": `
what/which_things/which_stock might/may/could/will/is_going_to get_over/end/run_out/be_finished/become_short/vanish by_DAY/this_week/before_DAY/soon/in_two_days/by_tomorrow
hafte_bhar/do_din/teen_din/kal/jaldi/is_hafte me/mein/tak/- kya/kya_kya/kaunsa_maal/kaunsi_cheez khatam/nipat/khallas/khatm ho_jayega/ho_jayegi/hone_wala/jaayega/hoga -/batao
athvadyabharat/athvadyabhrat/don_divsat/lavkar/udyaparyant/aathvadyat kay/kay_kay/konta_mal sampel/samptil/sampnar/kami_padel/sampun_jail -/ahe
athvadiyama/be_divasma/jaldi/kal_sudhi shu/shu_shu/kayo_mal pati_jashe/khutshe/khalas_thashe/puru_thashe/khuti_jashe/khatam_thai_jashe -
kis/kaunsi/kashachi/sheni cheez/vastu/- ki/chi/ni kami/tangi/shortage/kamtarta/achhat hai/ahe/che/hone_wali_hai/-
khatam_hone_wala/sampat_aalela/khutva_avelo saman/maal/list batao/dikhao/dakhav/batavo`,
  "stock.reorder": `
SUP/the_SUP_man/the_SUP_salesman/the_supplier/the_salesman is_here/is_standing_here/has_come/is_on_the_phone/is_coming what_should_i_tell_him/what_do_i_say/what_to_order/how_much/what_do_we_need
SUP/SUP_wala/supplier/salesman aaya_hai/khada_hai/aa_raha_hai/ka_phone_hai/ala_ahe/avyo_che usko/tyala/ene/use/- kya/kay/shu bolu/likhwau/batau/sangu/kahu/lena_hai/du -
ITEM mangwa/manga/order_kar/mangau/magvu/mangavi lu/loon/du/leu/ka/- kya/kitna/kiti/ketlu/-
should_i/do_i_need_to/shall_we/is_it_time_to order/buy/get/reorder more/some/- ITEM now/today/again/-
kal/udya/kale/subah/sakali/savare ke_liye/sathi/mate/- kitna/kiti/ketlu/kitni ITEM lagana/jamana/rakhna/lagel/joishe/thevaycha/bharna hai/chahiye/padega/-
udya/kale/kal/aaj bazaar_se/market_se/mandi_se/bajarat/bajarma/thok_se/- kya/kya_kya/kay_kay/kay/shu_shu/shu lana/anaycha/aanaycha/lavvanu/lavvu/uthana/laana hai/ahe/che/-
maal/saman/stock bharna/bharvu/bharaycha/mangana/mangvana hai/che/ahe kya_kya/kitna/kay/shu/-`,
  "stock.purchase": `
ITEM/SUP wale/wala/valya/vala/man/guy BY/ne/e/- NUM/NUM_packet/NUM_peti/NUM_loaves diye/dile/dili/apya/de_gaya/gave/left/dropped -/aaj
SUP/the_van/the_tempo/the_salesman/they/company dropped/left/unloaded/gave_us/delivered/sent/handed_over NUM/NUM_boxes/NUM_buckets/NUM_bags/NUM_cases of/- ITEM today/just_now/this_morning/-
NUM/NUM_boxes/NUM_cases/NUM_bags of/- ITEM just_came/came_just_now/unloaded/are_here/have_landed/added -/today
aaj/abhi/subah/- NUM_peti/NUM_bori/NUM_katte/NUM_carton/NUM_dabbe/NUM_crate ITEM utra/utri/utre/aa_pahuncha/rakhwaya/de_gaya/chhod_gaya/pahuncha/dal_gaya hai/hain/-
aaj/aata/- NUM_petya/NUM_gonya/NUM_poti/NUM_box ITEM utarlya/utarle/aalya/alya/takle/dile/pohochle -/ahet
aaje/hamna/- NUM_peti/NUM_guni/NUM_box/NUM_katta ITEM utri/utarya/utaryu/avi_gai/aapi_gaya/muki_gaya/pahochya -/che`,
  "stock.soldout": `
ITEM is/are/has/- all_sold/fully_sold/sold_already/completely_finished -/now
someone_asked_for/a_customer_wanted/- ITEM but/but_it/- is/was/- finished/over/not_there/gone/empty/zero
ITEM ka/cha/no/- maal/stock/saman/- khatam_samjho/khatam/nipat_gaya/sampla/khalas/puro/ud_gaya/zero/khallas/sampun_gela/khuti_gayu -/hai/samjha
last/aakhri/shevatcha/chhello ITEM bhi/hi/pan/- bik_gaya/chala_gaya/gela/gayo/de_diya/sold -
aata/ab/have/abhi ITEM nahi/nahi_hai/nahi_raha/nahi_milega/nahi_urla/nathi/nathi_rahyu apne_paas/dukaan_mein/dukanat/-`,
  "stock.count": `
i_can_see/i_see/we_are_down_to/there_are_only/just NUM ITEM on_the_shelf/on_the_rack/in_the_fridge/here/left/now
shelf_pe/rack_pe/fridge_mein/falivar/shelf_par/kapat_mein/ghodyavar NUM/sirf_NUM/fakt_NUM/bas_NUM/NUM_hi/NUM_j/- ITEM dikh_rahe/dikh_rahi/dikh_raha/pade/rakhe/distat/distayt/dekhay/ahet/che hai/hain/-
ITEM ka/chi/ni/- count/ginti/mojni/ganatri NUM/NUM_hai/NUM_aayi/NUM_ahe/NUM_che -
ab/aata/have/abhi NUM/sirf_NUM/fakt_NUM ITEM reh_gaye/reh_gaya/rahile/rahya/bache_hue_hain/shillak_rahile -/hain/che`,
  "stock.season": `
FEST/tyohar/sana/tahevar aa_raha_hai/aane_wala_hai/yetoy/ave_che/is_coming/najdeek_hai/javal_ala kya/kay/shu/what bharu/mangau/rakhu/taiyari_karu/thevu/lavu/to_stock/extra_rakhu -
kya/kitna/what/how_much/kay/shu zyada/extra/jast/vadhare/additional rakhna/mangana/order_karu/keep/thevaycha/rakhvanu FEST_ke_liye/FEST_pe/for_FEST/FEST_la/FEST_mate/FEST_sathi -
last_year/pichle_saal/magchya_varshi/gaya_varshe FEST_pe/FEST_mein/on_FEST/FEST_la/FEST_ma kya_bika/kitna_bika/what_sold/kay_vikla/shu_vechayu -/tha/hota/hatu`,
  "price.get": `
NUM/NUM_kilo/NUM_litre/- ITEM ka/ki/cha/che/chi/nu/nu kya/kay/shu/kitna lete/leta/lagate/gheta/ghetos/lo/lagta/bhav_gheta ho/hai/cho/-
what_do_we/what_do_you/how_much_do_we charge/take/ask for NUM/a/one/- ITEM
for_how_much/at_what_price/at_what_rate/for_what do_we/do_i/are_we/should_i sell/selling/give/charge ITEM/for_ITEM
ITEM kitne_ka/kitne_ki/kitne_mein/kitila/kitichi/ketlama/ketlanu/kitya_la de_rahe/dete/bechte/bech_rahe/deto/viktoy/apiye/aapie/vechiye/lagta hai/ho/hum/aapan/che/chhiye/-
ITEM aaj/aajcha/aajnu/aaj_ka/aaj_ki bhav/rate/bhaav/dar/daam/kimat kya/kay/shu/- hai/chal_raha/ahe/che/-
ek/one/1 kilo/litre/packet/piece/dozen ITEM kitne/kitna/how_much/kiti/ketla ka/hua/for/rupay/chya/na/- -`,
  "price.set": `
the/- new/latest/revised/today_onwards price/rate/mrp of/for ITEM is/will_be/to_be/should_be NUM/MONEY
from_today/from_tomorrow/from_now_on/starting_today sell/we_sell/charge/keep/make ITEM at/for/- NUM/MONEY -
aaj_se/kal_se/ab_se/ab/aajpasun/udyapasun/aajthi/kalthi/havethi ITEM NUM/MONEY mein/la/ma/me/ka/ke/ni/- bechenge/bechna/denge/viku/vikaycha/deu/vechishu/apishu/vechvu/kar_de/milega -/hai/che
ITEM ka/cha/no/ke/chi/ni rate/daam/bhav/kimmat/kimat badh_gaya/badh_gaye/vadhla/vadhyo/kam_hua/ghat_gaya/ghatla/ghatyo ab/aata/have/- NUM/MONEY hai/ahe/che/karo/kar_de/-
ITEM NUM/MONEY kar_de/kar_do/karna/kar/kari_de/laga_do/likh_do/rakh_do/set_karo -`,
  "pay.list": `
did/has/who anyone/anybody/someone/all pay/paid/send/sent online/by_phone/on_the_scanner/digitally/by_qr today/yesterday/-
phone_pe/scanner_pe/qr_pe/account_mein/khate_mein/bank_mein/phonevar/scanner_var/khatama kitna/kitne/kiti/ketla paisa/paise/paisa/rupiya aaya/aaye/aale/ale/avya/jama_hua aaj/kal/-
aaj/aajche/aajna/kal_ke ke/- digital/online/upi/scanner_wale payment/vyavhar/transaction/len_den/vahivat dikhao/batao/kitne/kiti/ketla/list/dakhav/batavo -`,
  "pay.check": `
some/an/one/this unknown/strange/random/new guy/person/man/number/customer/boy/fellow transferred/sent/put/paid/dropped MONEY/NUM and/then/but/- now_wants_it_back/wants_cash/says_by_mistake/asking_for_return/looks_fishy/is_it_real
ek/koi/kisi/kon/ek_naye/ek_anjaan ladke_ne/aadmi_ne/bande_ne/grahak_ne/aurat_ne/ne MONEY/NUM daal_diye/bheje/bhej_diye/dale/transfer_kiye/scan_kiye aur/phir/ab/- bol_raha_hai_galti_se/wapas_maang_raha/cash_maang_raha/bola_galti_se/keh_raha_wapas_do/cash_do
anolkhi/navin/eka/koni manasane/mulane/grahakane/vyaktine/ne MONEY/NUM pathavle/takle/dile/bharle ani/- rokh_magtoy/parat_magtoy/chukun_mhanto/cash_parat_magto/khare_ka -
koi/ajanya/ek/nava manase/chhokrae/ajanyae/grahake/vyaktie MONEY/NUM moklya/nakhya/transfer_karya ane/- rokda_pachha_mage/pachha_mage/bhul_thi_kahe/cash_mage che/chhe
is/ye/ha/aa payment/paisa/message/screenshot/paise fake/asli/khara/sacho/nakli/real/original/bharosemand/khote hai/ahe/che/or_not kya/ka/-
screenshot_dikhaya/screenshot_dakhavla/screenshot_batavyo/showed_a_screenshot par/but/pan/- paisa_nahi_aaya/no_money_came/paise_nahi_ale/paisa_nathi_avya/sahi_hai_kya -`,
  "cust.lapsed": `
which/what_about/any old/regular/loyal/- customers/families/people/faces have_we_lost/are_gone/no_longer_come/went_elsewhere/left_us/shop_elsewhere_now/are_we_losing -/lately
purane/pakke/roz_ke/june/jooni/juna/kayam_na/roj_che grahak/customer/log/girhaik/grahako ab/aata/have/hamna/halli/- nahi_aate/kahin_aur_jaate_hai/toot_gaye/yet_nahit/dusrikade_jatat/nathi_avta/bije_jay_che/chhod_diya/sutle/chhuti_gaya -
kis/kon/kaunsa/kona customer/grahak/girhaik ko/la/ne/- wapas_bulana/miss/parat_bolavaycha/pachha_bolavva/bulau hai/ahe/che/-
who/kaun/kon didnt_come/hasnt_come/nahi_aaya/ala_nahi/nathi_avyu this_month/is_mahine/ya_mahinyat/aa_mahine/kaafi_din_se/khup_divas/ghana_divasthi -`,
  "cust.info": `
what_does/what_all_does/what_do PERSON normally/usually/often/generally/- pick_up/take/buy/order/get -
PERSON hasnt/has_not/hasnt_been/isnt been_around/come/coming/around/shown_up/visited what_happened/lately/these_days/for_days/-
where_is/whatever_happened_to/how_is/is_everything_ok_with PERSON these_days/lately/now/-
wo/woh/te/pela/- PERSON aajkal/halli/hamna/kaafi_din_se/bahut_din_se/khup_divas/ghana_divasthi/ab/- kyu/kyun/ka/kem nahi/nahi/nathi aa_rahe/aa_rahi/aata/aati/yet/yet_nahit/avta/avti/dikhte/disat hai/hain/-
PERSON kaisa/kaise/kasa/kevo/kaunsa customer/grahak/girhaik hai/ahe/che/hain -
PERSON kitna/kiti/ketlu kharidte/kharch_karte/kharedi_kartat/kharide/lete hai/hain/che/ahet mahine_mein/mahinyat/mahinama/har_mahine/-`,
  "cust.top": `
who_are/show/list/name my/our/the most/very valuable/regular/loyal/important/top/big customers/families/buyers/spenders -
sabse/sabse_zyada/saglyat/sauthi kharcha/kharid/saman/paisa/kharedi/kharch/jast_kharch kaun/kon/kaunsa_ghar karta/karti/leta/deta/karto/kare/karte hai/che/ahe/apne_yaha/apni_dukaan_mein/-
vip/khaas/khas/mahatvache/mote/bade/pakke/moti grahak/customer/girhaik/grahako kaun/kon/dikhao/batao/dakhav/batavo/hai -`,
  "udhaar.get": `
how_much is/does/should/has PERSON supposed_to_pay/to_pay/left_to_pay/give_me/got_to_pay/run_up me/-/on_credit
PERSON wants_to_know/is_asking/asked/standing_here_asks his/her/their/the bill/balance/total/monthly_bill/account/dues/amount -
PERSON pe/par/var/upar/ke_upar/kadun kitna/kiti/ketlu/kitne chadha_hua/chadha/chadhla/chadhlay/chadyu/baki/yene/nikalta/levanu hai/ahe/che/-
PERSON ko/ne/la kitna/kitne/kiti/ketla dena/dene/dyaycha/dyayche/apvana/chukana hai/ahet/ahe/che/baaki_hai -
PERSON ka/cha/no/chi mahine_ka/is_mahine_ka/mahinyacha/mahinano/total/pura bill/hisaab/hishob/hisab batao/kitna_hua/kiti_zala/ketlo_thayo/nikalo/kadh/kadho -`,
  "udhaar.list": `
who_all/which_people/how_many_people/everybody_who/names_of_those_who have_to_pay/are_yet_to_pay/must_pay/are_due/take_credit/still_have_to_give me/-/money
kis_kis/kin_kin/kin_logon/kiske_kiske/kona_kona/kona_konakadun/konakonakadun/konakonakdun/konakadun/koni_koni/kone_kone se/ne/kadun/pasethi/- paisa/paise/udhaar/paisa lena/lene/yayche/yene/levana/lena_baki/vasool_karna/baaki hai/hain/ahet/ahe/che/-
market/bazaar/bahar/logon/baharun/bajar/bajaar mein/me/ma/ke_paas/- kitna/kiti/ketlo/mera_kitna paisa/udhaar/udhari/paise atka/phasa/baki/adakla/fasayela/atkelu hai/ahe/che
kaun/kon paisa_nahi_de_raha/udhaar_nahi_chuka_raha/paise_det_nahi/paisa_nathi_aapto/sabse_zyada_udhaar/sarvat_jast_udhari hai/ahe/che/-`,
  "udhaar.add": `
PERSON TO/ke_khate_mein/ke_naam/chya_navavar/na_khatama udhaar/udhar/udhari/credit/- likho/likh_do/chadhao/add_karo/lihi/lakho/dena_hai/note_karo -
PERSON took/has_taken/picked_up/bought/got ITEM/NUM_ITEM/a_ITEM/goods hell_pay_later/shell_pay_later/will_pay_later/not_paid_yet/no_money_now/pay_tomorrow/next_month
PERSON aaye_the/aayi_thi/aaya_tha/ale_hote/avya_hata/- NUM_ITEM/ITEM le_gaye/le_gayi/le_gaya/gheun_gele/gheun_geli/lai_gaya/lai_gai baad_me_denge/baad_mein/kal_denge/nantar_detil/udya_detil/pachhi_apshe/kale_apshe/mahine_pe_denge
NUM_ITEM/ITEM/ITEM_ki_NUM_bori PERSON le_gaye/le_gaya/le_gayi/la_dile/ko_diya/ne_apyu/gheun_gele udhaar/udhar/udhaar_pe/khate_mein/khatyavar/khate/-
PERSON ke/chya/na/ki khate/udhaar/hisaab/khatyat/khatama mein/me/ma/- jod_do/add_kar/badha_do/MONEY/NUM/likh_do/likho/vadhva/umero MONEY/NUM/-
PERSON ne/ni/BY/- paise_nahi_diye/paise_dile_nahit/paisa_nathi_apya/baad_mein_dega/udhaar_kiya MONEY/NUM/NUM_ITEM/ka_NUM likho/likh_lo/lihi/lakho/-`,
  "udhaar.pay": `
PERSON just/today/finally/- handed/gave/paid/sent/transferred/dropped/cleared/returned me/us/back/- MONEY/NUM/his_balance/her_dues -/today/in_cash/by_upi
PERSON ke/che/na/chya/ka MONEY/NUM aa_gaye/aa_gaya/aaye/ale/aale/avi_gaya/avya/mil_gaye/milale/mali_gaya/jama_ho_gaye -/aaj/upi_pe
PERSON BY/BY/- MONEY/NUM pakda_diye/thama_diye/transfer_kiye/upi_kiya/bheje/pathavle/moklya/dile/apya/haath_mein_diye -/aaj/abhi
PERSON BY/- udhaar/khata/hisaab/purana_hisaab/udhari/khatu clear/chukta/saaf/chukavi/fedli/puro/band/settle kiya/kar_diya/keli/karyu/karyo/kar_gaye MONEY/NUM/MONEY_dekar/-`,
  "udhaar.remind": `
could_you/can_you/please/- write/make/draft/prepare/send a/- gentle/polite/sweet/strict/firm/short/nice message/reminder/note/text to/for PERSON for_the_balance/about_the_money/for_payment/-
PERSON TO/se/- pyaar_se/narmi_se/izzat_se/premane/shantpane/prem_thi/- bolo/bol/kaho/sang/saang/kaho/keh_do ki/ke/- paise/paisa/udhaar bhej_de/bhej_dein/de_do/pathva/dya/mokli_de/apo/lauta_do/chuka_de
PERSON se/kadun/pasethi paise/paisa/udhari/vasooli maangna/mangna/maagaycha/vasool/magvana/mangva/karni/vasul hai/ahe/che message/kaise/likho/lihi/lakho
PERSON TO paise/payment/udhaar/bill/baaki ke_liye/sathi/mate/ka/cha/no phone/sms/whatsapp/message/chithi/note bhejna/pathvaycha/moklvo/taiyar_karo/banao/lihun_de/lakhi_apo hai/-`,
  "order.read": `
bhaiya/bhai/kaka/uncle/hi_bhaiya/dada/anna/- NUM_ITEM_NUM_ITEM/NUM_ITEM_aur_NUM_ITEM/NUM_ITEM_ani_NUM_ITEM/NUM_ITEM_ane_NUM_ITEM/NUM_ITEM_and_NUM_ITEM ghar_bhijwa_dena/ghar_bhej_do/ghari_pathva/ghare_moklo/ghare_mokaljo/for_home_delivery/bhijwana/parcel/ready_rakhna/nikal_ke_rakho -/jaldi/please
mujhe/mala/mane/humko/i_want/we_need/we_want NUM_ITEM_NUM_ITEM/NUM_ITEM_aur_NUM_ITEM/NUM_ITEM_and_NUM_ITEM/NUM_ITEM_ani_NUM_ITEM chahiye/pahije/joiye/today/lagega/havet -`,
  "day.close": `
closing_up/locking_up/wrapping_up/chalo/going_home/done_for_the_day now/dukan_band/for_today/- MONEY/NUM in_the_drawer/in_the_till/cash/cash_hai/in_the_galla/nakad ITEM_khatam/ITEM_finished/-
dukaan/shop/dukan/shutter band/gira_raha/band_kartoy/bandh_karu_chu/band_kar_raha/pada_raha MONEY/NUM/hu_MONEY/hu_NUM cash/rokh/rokda/nakad/galle_mein hai/ahe/che/- ITEM_khatam/ITEM_sampla/-
galle_mein/gallyat/gallama/drawer_mein/peti_mein aaj/total/- MONEY/NUM nikle/hai/ahet/che/bache/rakhe -/cash`,
  "undo.last": `
no_no/no/nahi_nahi/nako/na_na/- that/ye/yeh/te/he/aa/wo was_a_mistake/galat_hai/galti_thi/chukicha_ahe/khotu_che/was_wrong/nahi_likhna_tha/nahi_chahiye remove_it/hatao/hatado/kadh/kadhi_nakh/nikalo/kaadh
ye/wo/yeh/he/aa/te wala/wali/vali/- entry/line/nond/nondh/hisaab/likha_hua hatao/nikalo/udao/udado/mita/mitao/kadh/kadhun_tak/kadhi_nakho/delete -/galat_hai
wapas/parat/pachhu/undo/reverse karo/le_lo/ghe/lo/kar/jaisa_tha_waisa_karo pichhla/last/shevatcha/chhellu/- -`,
  "expense.add": `
tempo/auto/light/lights/plumber/safai/cleaner/helper/chai/tea/milk/water/paper/transport/rickshaw/police/society wala/wale/guy/man/boy/walyala/valane/ko took/le_gaya/ko/la/ne/got/ne_liye MONEY/NUM diye/diya/dile/apya/-
i/maine/mi/me gave/paid/diye/dile/apya/spent/kharch_kiye MONEY/NUM to_the/for_the/for/on/- tempo/plumber/light_bill/tea/helper/cleaner/repair/water/diesel/mazdoor -/today
light/bijli/veej/pani/phone/internet/wifi/gas/society/godown ka_bill/cha_bill/nu_bill/bill/maintenance/recharge/bhada bhara/bhar_diya/bharla/bharyu/paid/diya MONEY/NUM -/aaj
MONEY/NUM kharch/kharcha/kharcho likho/lihi/lakho/note_karo/add_karo/hua/zala/thayo tempo_ka/chai_ka/diesel/hamali/safai/mazdoori/repair_ka -`,
  "expense.list": `
where/kahan/kuthe/kya is/does/- my/mera/maza/maru money/paisa/paise go/going/ja_raha/jato/jay/gaya this_month/is_mahine/hai/che/ahe/lately
is_mahine/aaj/is_hafte/ya_mahinyat/aa_mahine kitna/kitne/kiti/ketlo uda_diya/uda/gaya/kharcha_kiya/kharch_kiya/kharch_zala/udavla/vaprya/kharch_thayo/nikal_gaya -/hai/che
tempo/chai/petrol/light/repair pe/var/pachhal/mein/ma kitna/kiti/ketlo gaya/kharch_hua/gela/kharch_zala/kharch_thayo/laga is_mahine/-
dukaan/dukan/shop chalane/running/chalavaycha/chalavvano ka/cost/kharch/kharcho kitna/kitni/how_much/kiti/ketlo aata/padta/hota/thay hai/ahe/che/-`,
  briefing: `
what/kya/kay/shu should_i/do_i/mujhe/mala/mare/- focus_on/look_at/dhyan/lakshat/dhyan_ma/keep_in_mind/watch rakhna/thevaycha/rakhvanu/dena/dyaycha/apvanu/- today/aaj/aaje/hai/ahe/che
aaj/aaje/today/aata/abhi sabse_pehle/pahile/pahela/first/sabse_zaroori/mukhya kya/kay/shu/what karu/karna_hai/karaycha/karvu/to_do/dekhu -
good_morning/suprabhat/chalo/ok/namaste aaj/aaje/- kya/kay/shu plan/khaas/vishesh/khas/special hai/ahe/che/batao
kuch/kahi/kai/anything khaas/gadbad/important/navin/navu/khas/urgent/pending aaj/hai_aaj/ahe_ka/che/today/for_me -
dukaan/dukan/shop ka/cha/nu/- haal/hal_chal/kashi_ahe/kem_chale/status/report/summary batao/sang/kaho/dikhao/- -`,
  smalltalk: `
tell_me/sunao/say/sang/kaho a/ek/- joke/chutkula/vinod about/- cats/shop/-
are_you/tum/tu/tame/tumhi/aap real/human/a_person/insaan/manus/manas/machine/computer/ai/robot ho/ahes/cho/ahat/hai/- kya/ka/-
tum/aap/tu/tumhi/tame theek_ho/kaise_ho/kasa_ahes/kem_cho/kashi_ahes/majama/bore_ho_gaye/thak_gaye/so_rahe -/bhai
i_am/main/mi/hu tired/bored/happy/thak_gaya/khush/kantalloy/thaki_gayo/sad today/hu/ahe/chu/-
i_love_you/you_are_smart/you_are_stupid/bahut_smart_ho/bewakoof/khup_hushar/saras_che/pagal -`,
  help: `
i_dont/mujhe/mala/mane know_how_to/samajh_nahi/samajat_nahi/khabar_nathi/nahi_pata use/start/aa_raha/ask/kasa/kevi_rite/kaise this/you/karu/puchu/vaparu/chalau -
what_can_i_say/what_all_can_i_ask/give_me_examples/kya_kya_pooch_sakta/kya_pooch_sakta/udaharan_do/udaharan_de/kay_vicharu/shu_puchhu/example -/hu/do/please`,
  limits: `
how/where/should should_i/to/can_i/i invest/save/put/borrow/get_loan/register/file my/a/- savings/money/gst/company/licence/tax/mutual_fund/fd/gold/crypto -/this_year
bank/sarkar/mudra/finance se/kadun/pasethi/ka/chi loan/karz/karj/madad/subsidy/yojana kaise/kasa/kevi_rite/kab/milega le/lu/ghyaycha/levi/milega/milel/malshe -/kya
my/mere/mera/mazya/mara son/daughter/child/bachche/mulala/dikra/wife/mother/beta has/ko/la/ne fever/bukhar/tap/tav/khansi/cough/pain/dard/ulti/loose_motion what/kya/kaunsi_dawa/kay/shu should_i_give/du/deu/apu/khilau -
paisa/paise/savings/bachat kahan/kuthe/kya/where/share_market/sone_mein lagau/invest/guntavu/rokvu/lagana/daalu -/chahiye/sahi_hai
licence/license/fssai/gst/udyam/pan registration/number/kaise/kasa/kevi_rite banwau/kadhu/kadhavvu/nikalu/milega/apply -
i/mujhe/mala/mane want/chahiye/pahije/joiye legal/kanuni/kaydeshir/kaydakiya help/salah/madad/salla -`,
  why: `
on_what_basis/based_on_what/what_makes_you/who_told_you/kis_base_pe/kashachya_aadhare/kya_aadhare do_you_say_that/that/say_that/bola/bol_rahe_ho/sangtos/kaho_cho -
where/kahan/kuthun/kyathi did_you_get/se_mila/se_nikala/milala/kadhla/lavya this/ye_number/ye_hisaab/ha_akda/aa_akdo/it -
explain/samjhao/samjav/samjavo/detail/details_mein thoda/please/zara/nit/barabar/batao/- -
sach/sachi/khare/kharach/sachu/are_you_sure/pakka/nakki mein/ka/-/hai kya/-/na`,
  "settings.lang": `
LANG me/mein/madhe/madhye/ma/in/- jawab/uttar/reply/answer/jawaab do/de/dya/apo/please/dijiye/aapo -
mujhe/mala/mane/i LANG samajh/kalte/avde/understand/aati/aavde aati_hai/-/che/only/hai LANG_mein_bolo/speak_LANG/-
can_we/shall_we/could_you/ab/aata/have use/switch_to/chalo/speak/bolu_ya/vapru LANG/LANG_mein/LANG_madhe/LANG_ma -`,
  "settings.speed": `
too_fast/too_slow/bahut_tez/bahut_dheere/khup_fast/khup_halu/bahu_jaldi/bahu_dhimu bol_rahe_ho/bol_raha/boltoy/bolo_cho/speaking/hai/- -
samajh_nahi_aaya/kalala_nahi/na_samjayu/didnt_catch_that dheere_bolo/halu_bol/dhime_bolo/say_it_slowly/speak_slowly -`,
  "settings.voice": `
read_it_aloud/bol_ke_sunao/bolun_dakhav/boline_sambhlavo/speak_the_answer/padh_ke_sunao/vachun_dakhav -/please
be_quiet/keep_quiet/shut_up/no_sound/without_sound/sirf_likho/awaaz_mat_karo/fakt_lihi/fakt_lakho/bas_likho -/please`,
  greet: `
hello/hi/namaste/namaskar/salaam/pranam/ram_ram/jai_shri_krishna/kem_cho/good_afternoon/sat_sri_akal/vanakkam galla/bhai/ji/sab/-
suprabhat/shubh_prabhat/shubh_sakal/good_morning/shubh_savar galla/ji/-`,
  thanks: `
ok/theek_hai/bas/chalo/thik_ahe/barabar thanks/thank_you/shukriya/dhanyavad/aabhar -
very_good/well_done/perfect/super/ekdum_sahi/zabardast/ek_number/lai_bhari/mast_kaam/jordar/waah/bahut_badhiya -/bhai`,
  unknown: `
will/is/does it rain/be_hot/be_cold/snow/raining today/tomorrow/this_week/-
aaj/kal/udya/aaje/kale baarish/barish/paus/varsad/dhoop/thand/garmi/un hogi/hoga/padel/padshe/hai/asel kya/ka/ke_nahi/-
who/kaun/kon/what/where is/hai/ahe/che the_prime_minister/the_president/pradhan_mantri/pantapradhan/vadapradhan/the_chief_minister/shah_rukh_khan/the_capital -
aaj/kal/udya/aaje india/bharat/mumbai/team/csk ka/cha/ni/- match/game/samna hai/ahe/che/kab_hai/kya_hua/kiske_saath kya/ka/-
translate/spell/calculate/solve/count this/the_word/NUM_plus_NUM/to_NUM/- -
what/kitne/kiti/ketla time/baje/vajle/vagya is_it/hai/hue/-/che now/abhi/-
aaj/today kaunsi/konti/kai/what date/tarikh/din/vaar/day hai/ahe/che/is_it/is_it_today -
recommend/suggest/batao/find a/koi/- restaurant/hotel/movie/book/phone/doctor/school near_me/nearby/accha_sa/-
meri/mera/my shaadi/exam/birthday/train/result kab/when/kaise is/hai/hogi -`,
};
