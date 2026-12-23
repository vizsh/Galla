/* Phrase patterns the intent model learns from. One spelling covers every script, because the
   model sees sounds, not letters: "kitna", "कितना" and "કેટલા" are reduced the same way before training.
   a/b/c = choose one, _ = space inside a choice, - = leave out.
   ITEM PERSON SUP NUM MONEY stand for whatever the shop's own words turn out to be. */
import type { IntentId } from "../nlu.ts";

export const CORPUS: Partial<Record<IntentId, string>> = {
  "sales.total": `
give_me/tell_me/show_me/what_is todays/yesterdays/the/this_weeks total/sale/sales/figure/takings -/please
how_much cash/money/business came_in/did_we_get/was_there today/yesterday/this_week/-
aaj/kal/abhi_tak galle_mein/gallyat/gallama/dukaan_mein/total/kul/ekun/- kitna/kitne/kiti/ketlu aaya/hua/ale/ala/zala/avyu/thayu/paisa_aaya hai/-
what_is/whats/how_much_is/tell_me/show/- my/our/the/todays/yesterdays sale/sales/total/revenue/takings/business/earnings/collection so_far/today/yesterday/this_week/this_month/last_month/for_the_week/for_the_month/on_DAY/on_DAY
how_much did_we/did_i/have_we sell/make/earn/collect/do today/yesterday/this_week/last_week/this_month/last_month/on_DAY
how_did/how_was the_shop/we/business/i_do/- do/go/- today/yesterday/this_week/on_DAY/last_week
aaj/kal/parso/is_hafte/pichle_hafte/is_mahine/pichle_mahine/DAY/DAY/DAY ka/ki/ko/- sale/bikri/dhandha/kamai/collection/total/hisaab/galla/business/- kitna/kitni/batao/dikhao/- hua/hui/thi/tha/kiya/aaya/bana/-
aaj/kal/abhi_tak/is_hafte/is_mahine kitna/kitne/kitni kamaya/kamaye/bika/becha/dhandha_hua/bikri_hui/paisa_aaya/total_hua/maal_bika/aamdani_hui humne/maine/-
aaj/aajchi/aajcha/kaal/kaalchi/ya_athvadyat/ya_mahinyat/magchya_mahinyat/DAY kiti/ekun vikri/dhanda/kamai/hishob/vakra zala/zali/kela/kamavle/kamavla/hoti/sang/ahe/-
aaje/aajnu/aajni/gai_kale/gaikale/kale/aa_athvadiye/aa_mahine/gaya_mahine/DAY ketlu/ketlo/ketli/kul vechan/dhandho/kamani/vakro/aavak thayu/thayo/kamaya/hatu/che/batavo/-`,
  "sales.item": `
how_much/how_many ITEM did_we_sell/was_sold/sold/went/have_we_sold today/yesterday/this_week/this_month/-
did_we_sell/did_i_sell/are_we_selling a_lot_of/much/any/- ITEM today/yesterday/this_week/-
ITEM sales/sale/sold today/yesterday/this_week/last_week
aaj/kal/is_hafte/is_mahine/- ITEM kitna/kitne/kitni/kitne_packet bika/biki/bike/gaya/gaye/nikla/nikle/nikli/becha/beche/bik_gaye
ITEM ki/ka sale/bikri kitni/kaisi/- hai/hui/thi/- aaj/kal/is_hafte/-
aaj/kaal/ya_athvadyat/- ITEM kiti vikla/vikle/vikli/gela/gele/gela/khapla/khapli
aaje/kale/gai_kale/- ITEM ketlu/ketla/ketli vechayu/vechaya/vechai/gayu/gaya/khapyu`,
  "sales.top": `
which/what are_my/are_the/is_my/is_the/- best/top/star/most_popular/hot/fastest selling/moving/- items/products/things/item/product/seller/goods today/this_month/-
what/which_item/which_product sells/sold/moves/earns/goes the_most/fastest/best/most today/this_week/this_month/on_DAY/-
what/which_items/which_things is/are/just/- not_selling/not_moving/slow/gathering_dust/lying_around/sitting_on_the_shelf/stuck/dead_stock/selling_least/hardly_sell
sabse/sab_se zyada/jyada/jada/kam/tez/acha/badhiya kya/kaunsa/kaunsa_maal/kaunsi_cheez/- bikta/bikti/bika/chalta/chalne_wala/bikne_wala/nikalta/khapta hai/item/maal/saman/cheez/-
kaunsa/kaunsi/kya/kaun_kaunsa saman/maal/cheez/item/- nahi_bik_raha/bik_nahi_raha/pada_hua_hai/pada_pada_kharab/padha_rehta_hai/atka_hai/dhool_kha_raha/kam_bikta_hai/chalta_nahi/slow_hai
best/top/hit/star/zyada_chalne_wala item/maal/saman/product/chalne_wala_item/bikne_wala kaunsa/kya/batao/- hai/-
saglyat/sagalyat/sarvat jast/kami/jasta kay/konta_mal/konti_vastu/- viklat/vikla_jata/chalnara/khapto/vikto/vikle_gele/chalto mal/vastu/ahe/-
kay/konta_mal/konti_vastu/kasla_mal viklat_nahi/vikla_jat_nahi/khapat_nahi/padun_ahe/chalat_nahi/padlay
sauthi vadhu/vadhare/ochhu shu/kayo_mal/kai_vastu/- vechay/chalto/vechato/khape/vechayu mal/vastu/che/-
kayo_mal/kai_vastu/shu vechato_nathi/vechatu_nathi/chalto_nathi/padyo_che/padi_rahyu/khapto_nathi`,
  "sales.compare": `
is/are/was/how_is/how_does today/this_week/this_month/we/business/sale better/worse/more/less/up/down/doing/look/compare than/against/to/versus/compared_to yesterday/last_week/last_month/usual
compare/show_difference/difference today/this_week/this_month/- with/to/and/between yesterday/last_week/last_month
kal/pichle_hafte/pichle_mahine/last_week/last_month/pehle se/ke_mukable/ke_muqable/ki_tulna_mein zyada/jyada/kam/behtar/accha/kaisa/badha/ghata/farak hua/hai/chal_raha/ya_kam/hui/kitna/-
aaj/is_hafte/is_mahine kal/pichle_hafte/pichle_mahine se zyada/kam/behtar/accha/kaisa hua/hai/chal_raha_hai/ya_kam
kaalpeksha/kal_peksha/magchya_athvadyapeksha/magchya_mahinyapeksha/magchya_athvadyashi jast/kami/changla/kasa/tulna zala/zale/zali/ahe/chalu_ahe/ki_kami/kar/-
gai_kal_karta/gaikal_karta/gaya_athvadiya_karta/gaya_mahina_karta/gaya_athvadiya_sathe vadhare/ochhu/saru/kevu/sarkhavo/sarkhamani thayu/che/ke_ochhu/chale_che/karo/-`,
  "sale.record": `
sold/just_sold/i_sold/we_sold/note_sale_of/record_sale NUM ITEM for_MONEY/cash/upi/in_cash/-
NUM ITEM becha/beche/bechi/bech_diya/bech_diye/bika/bik_gaye MONEY_mein/MONEY_ka/cash/upi/likho/-
MONEY ki/ka/- sale/bikri/maal likho/hui/becha/note_karo cash/upi/-
NUM ITEM vikla/vikle/vikli/vikun_takle MONEY_la/rokh/upi/-
NUM ITEM vechya/vechyu/vechi/vechi_didhu MONEY_ma/rokda/upi/-`,
  "stock.level": `
ITEM ke/ka/ki/na/ni/cha/che kitne/kitna/kitni/kiti/ketla/ketli packet/peti/bori/theli/goni/dabbe/piece/- hai/hain/ahet/ahe/che/bache_hain/shillak -/abhi
ITEM kitna/kitni/kitne hai/hain/bacha -
how_much/how_many ITEM is_left/are_left/do_we_have/do_i_have/left/remaining/in_stock/is_there/we_have
is_there/do_we_have/do_i_still_have/any/have_we_got/check/check_stock_of/stock_of ITEM left/in_stock/-/in_the_shop/remaining
ITEM stock/left/remaining/quantity/how_much/available
ITEM kitna/kitni/kitne bacha/bache/bachi/pada/baaki/stock/rakha hai/hain/hua_hai/-
ITEM hai/bacha_hai/ka_stock/ka_kitna_maal/ka_kitna_stock kya/kitna/hai/dukaan_mein/na/batao/-
kya/dukaan_mein/apne_paas ITEM bacha/hai/pada/hoga/kitna hai/kya/-
ITEM kiti/ahe/kitisa shillak/urla/urle/urli/baki/ahe/ahet/ahe_ka
ITEM ketlu/ketla/ketli baki/bachyu/bachi/padyu/stock/vadhyu che/chhe/-
ITEM che/baki_che/stock_ma_che dukan_ma/ke_nahi/-`,
  "stock.low": `
what/which_items/which_things/what_all is/are/will/do_i_need_to about_to_finish/running_low/running_out/finish_soon/run_out/low/refill/going_to_finish/getting_over/top_up
low_stock/shortage/items_running_out/what_is_short/what_needs_refilling list/today/-
kya/kaunsa_saman/kaunsa_maal/kaunsi_cheez/kya_kya/dukaan_mein_kya khatam/khtam/kam/short/jaldi_khatam hone_wala_hai/hone_ko_hai/hoga/hogi/hai/pad_raha_hai/ho_raha_hai/ho_jayega
stock/maal/saman kya_kya/kitna kam_hai/kam_pad_raha/khatam_ho_raha/ki_kami_hai
kay/kay_kay/konta_mal/konti_vastu/lavkar_kay sampat/kami/sampnar/sampat_ala/kami_padtay/kami_padtoy ahe/alay/ahet/-
shu/shu_shu/kai_vastu/kayo_mal/jaldi_shu khutva/khatam/ochhu/khalas/khutshe/ochhu_pade/puru thavanu/avyu/thashe/che/-`,
  "stock.reorder": `
what/what_all/which_items should_i/do_i_need_to/must_i/to order/buy/get/bring/purchase/stock tomorrow/today/from_SUP/for_tomorrow/from_the_market/from_the_wholesaler/this_week/on_DAY/-
make/prepare/give_me/create/write my/the/an/- order/order_list/purchase_list/buying_list/indent for_SUP/for_tomorrow/from_SUP/-
order/buy/purchase from_SUP/for_SUP/for_tomorrow
what_should_we/how_much_should_we/how_many_to bake/make/prepare/cook tomorrow/for_tomorrow/today
how_many ITEM should_i/to/do_we bake/make/order/buy tomorrow/-
kya/kya_kya/kitna/kitna_maal mangana/mangwana/lena/lana/order_karna/kharidna/likhwana/uthana/chahiye hai/padega/-
SUP/SUP_wale/supplier/salesman/agent/mandi se/ko/aayega kya/kya_kya mangau/mangana_hai/lena_hai/chahiye/likhwau/order_dena_hai/uthana_hai/mangwana_hai
order/saman/maal/kal/kharidi ki/ke_liye/- list/order/parcha bana_do/banao/nikalo/taiyar_karo/likho
kal/kal_ke_liye/aaj ITEM/kya/kitna/kitne/- kitne/kitna/kya/- banana/banane/banau/banaye/pakana/taiyar_karna hai/hain/-
udya/udyasathi/aaj/- kay/kay_kay/kiti magvaycha/magvayche/magvu/ghyaycha/anaycha/kharedi_karaychi/banvaycha/banvayche ahe/ahet/-
SUP kadun/la kay/kay_kay/kiti magvaycha/ghyaycha/magvu/order_dyaychi ahe/-
order/kharedi/udyachi chi/- yadi/list kar/banva/dya/tayar_kara
udya ITEM/- kiti/kay banvayche/banvaychi/banvaycha/karaycha ahe/-
kale/aavti_kale/aaje/- shu/shu_shu/ketlu mangavvanu/mangavu/levanu/lavvanu/kharidvanu/banavvanu/banavvana che/joiye/-
SUP pasethi/ne shu/shu_shu/ketlu mangavvu/levanu/mangavu/order_apvo che/-
kale ITEM ketla/ketlu/- banavvana/banavva/banavvanu che/-`,
  "stock.purchase": `
ITEM ke/ka/ki/- NUM/NUM_packet/NUM_peti/NUM_dabbe aaye/aaya/aayi/mile/aa_gaye hain/-
ITEM aaya/aayi/ala/ali/ale/avyu/avya NUM/NUM_packet/NUM_peti -
got/received/bought/just_got/SUP_delivered/van_dropped/add/we_got/purchased NUM/NUM_boxes/NUM_cases/NUM_packets/NUM_bags of/- ITEM today/from_SUP/to_stock/this_morning/-
NUM/NUM_boxes/NUM_kg/NUM_packets of/- ITEM came/came_in/arrived/delivered/received/has_come/dropped/landed today/this_morning/-
NUM/NUM_peti/NUM_bori/NUM_packet/NUM_kilo ITEM aaya/aaye/aayi/aa_gaya/aa_gaye/aa_gayi/utra/utri/mila/mile/laya/laye/kharida/dala/pahuncha hai/hain/aaj/-
ITEM NUM/NUM_peti/NUM_packet/ki_NUM_peti/ke_NUM_packet aaya/aaye/aayi/mila/mile/utri/utra/add_karo/stock_mein_dalo/le_liya hai/-
NUM/NUM_petya/NUM_goni/NUM_kilo/NUM_pakit ITEM ala/ale/ali/alya/milala/milale/ghetla/ghetle/utarla ahe/ahet/-
NUM/NUM_peti/NUM_theli/NUM_kilo ITEM aavyu/aavya/aavi/malyu/malya/kharidyu/lavya/utaryu che/-`,
  "stock.soldout": `
ITEM is/are/has/just/- finished/over/sold_out/out_of_stock/all_gone/got_over/ran_out/gone/finished_now
no_more/no/ran_out_of/we_are_out_of/out_of/there_is_no/no_stock_of ITEM left/-
ITEM khatam/khatm/khallas/khatam_ho_gaya/khatam_ho_gayi/khatam_ho_gaye/nahi_bacha/nahi_bachi/nahi_hai/sab_bik_gaya/khatam_ho_chuka/khatam_ho_chuki hai/ab/-
ITEM sampla/sampli/sample/sampale/urla_nahi/urli_nahi/urle_nahi/shillak_nahi/sampun_gela ahe/-
ITEM khatam/khalas/khalas_thai_gayu/khatam_thai_gayu/nathi_bachyu/nathi_bachi/puru_thai_gayu/pati_gayu/nathi_rahyu/khatam_thai_gai che/-`,
  "stock.count": `
only/just/counted/i_counted/there_are/there_is NUM ITEM left/remaining/on_the_shelf/now/-
ITEM NUM/only_NUM/count_NUM/is_NUM left/remaining/on_the_shelf/in_stock/-
maine_gina/gina_to/ginti_ki/sirf/bas/total NUM ITEM hai/hain/bache/bacha/bachi/nikle/nikla/bache_hain/bacha_hai
ITEM sirf_NUM/NUM_hi/bas_NUM/NUM/ke_NUM_packet bacha/bache/bachi/pada/pade/hai hai/hain/-
mi_mojle/mojle/fakt/ekun NUM ITEM ahet/ahe/urle/urla/urlet/shillak
ITEM NUM/fakt_NUM/NUMch urle/urla/urlet/shillak/ahet/ahe -/ahet
me_ganya/ganya/fakt/matra/kul NUM ITEM che/bachya/bachyu/bachya_che
ITEM NUM/fakt_NUM/NUM_j baki/bachya/bachyu/vadhya/che che/-`,
  "stock.season": `
what/how_much/which_items/what_all should_i/do_i_need_to/to stock/keep/order/buy/prepare for/before/during FEST/FEST/FEST/festival/the_festival/the_season/summer/exams
FEST/FEST/FEST/festival/season/tyohar preparation/prep/list/stock/ki_taiyari/ka_stock/ke_liye_kya_rakhu
FEST/FEST/FEST/tyohar/garmi/exam/season ke_liye/ke_time/mein/pe/se_pehle kya/kitna/kya_kya/kitna_ITEM rakhu/mangau/lana/rakhna/zyada_rakhna/lena/stock_karu/bikega chahiye/hai/-
FEST_sathi/FEST_sathi/FEST_chi/FEST/sana_sathi/sanachi kay/kiti/kay_kay/tayari thevu/magvu/thevaycha/ghyaycha/anu/karaychi/-
FEST_mate/FEST_mate/FEST_ni/FEST/tahevar_mate/tahevarni shu/ketlu/shu_shu/taiyari rakhu/mangavu/rakhvu/levu/lavvu/karvi/-`,
  "price.get": `
what_is/whats/tell_me/give_me the/- price/rate/mrp/cost/selling_price of/for ITEM
how_much is/for/are/does ITEM/a_ITEM/one_ITEM -/cost/each/per_kg/sell_for
ITEM price/rate/mrp/cost/how_much/price_please
ITEM kitne_ka/kitne_ki/kitne_ke/kitne_mein/kaise_diya/kaise/kya_bhav/kya_rate/ka_rate/ka_daam/ka_bhav/ki_kimat/ka_mrp kya/kitna/batao/- hai/-
ITEM ka/ki/cha/chi/che/no/ni/nu bhav/rate/daam/kimat/bhaav/dar/kimmat kay/kya/shu/kiti/sang/kaho/- ahe/hai/che/-
ITEM kitila/kitichi/kiticha/kevdhyala/ketlanu/ketlana/ketlani/ketlama ahe/che/dila/-`,
  "price.set": `
set/change/make/update/increase/reduce/raise/drop/fix price_of/rate_of/the_price_of/- ITEM price/rate/- to/at/- NUM/MONEY
ITEM is/should_be/will_be/now/new_price/new_rate/costs/price_is_now NUM/MONEY now/from_today/from_tomorrow/-
sell ITEM at/for NUM/MONEY now/from_today/from_now
ITEM ka/ki/ke/- daam/rate/bhav/kimat/- badha_ke/ghata_ke/ab_se/kal_se/aaj_se/ab/- NUM/MONEY kar_do/karo/kar_dena/rakho/likho/hai_ab/ka/ke/ki/bech
ab/ab_se/kal_se/aaj_se ITEM NUM/MONEY ka/ke/ki/mein/rupaye bechna/milega/hai/kar_do/-
ITEM rate/daam/bhav badalna/badlo/change_karna/badal_do hai/-
ITEM chi/cha/che/- kimmat/bhav/dar/rate/- aata/aajpasun/- NUM/MONEY kar/kara/theva/thev/keli/zali
ITEM no/ni/nu/- bhav/kimat/rate/- have/have_thi/kal_thi/- NUM/MONEY karo/kari_do/rakho/karvo_che/na/no`,
  "pay.list": `
show/list/see/how_many/what todays/my/all/the/- upi/gpay/phonepe/online/paytm/bank payments/payment/money/transactions/receipts today/yesterday/received/received_today/came/came_in/-
how_much/did_any money/amount/payment came/come/received/in on/by/through/via upi/gpay/phonepe/online today/yesterday/-
how_many_people/how_many/who paid by/through/on upi/gpay/online today/-
aaj/kal/abhi_tak upi/gpay/online/phonepe/paytm/jeepay se/pe/mein/ka/par/- kitna/kitne/kitne_paise/kitna_paisa aaya/aaye/aye/mila/jama_hua
upi/gpay/online/phonepe wala/ke/ka/- payment/hisaab/paisa/paise/len_den dikhao/batao/list/kitna_aaya aaj_ka/aaj_ke/kal_ka/-
aaj/kaal/aajche upi/gpay/online ne/che/var/- kiti/kiti_paise/payment/vyavhar ale/aale/dakhva/zale/dakhav/-
aaje/kale/aajna upi/gpay/online thi/na/ma/- ketla/ketla_paisa/payment/hisab aavya/batavo/malya/thaya/-`,
  "pay.check": `
is/was/are this/the/that/last/any/MONEY/the_MONEY payment/transfer/upi/payments safe/genuine/real/ok/fake/suspicious/fine/trustworthy
someone/a_stranger/an_unknown_person/unknown_number/new_customer/a_man/some_guy sent/paid/transferred/gave MONEY/NUM and_wants_cash_back/looks_odd/looks_strange/should_i_trust_it/is_it_ok/by_mistake/asking_for_refund/-
got/received MONEY/NUM from_an_unknown_number/from_a_stranger/from_someone_i_dont_know looks_odd/suspicious/is_it_safe/strange/-
MONEY/NUM/last/aakhri/koi/yeh wala/ka/- payment/transfer/paisa sahi/asli/theek/nakli/galat/farzi/safe/gadbad/jhol hai/hai_kya/hai_na/to_nahi/lag_raha_hai/lagta_hai
kisi_ne/ek_aadmi_ne/anjaan_ne/ek_customer_ne/kisi_anjaan_ne/ek_bande_ne MONEY/NUM bheja/bheje/bhej_diye/dala/transfer_kiya hai/aur_cash_wapas_maang_raha_hai/galti_se_bola/asli_hai_kya/de_du_kya/theek_hai_kya/-
MONEY/NUM ka/- payment/paisa aaya/aaya_hai kuch_gadbad/ajeeb/shak_hai/sahi_hai_kya/ajeeb_lag_raha/kuch_theek_nahi/pakka_hai_kya lag_raha_hai/-
MONEY/NUM/shevtcha/kahi/kontahi cha/che/- payment/vyavhar barobar/khara/khare/khota/surakshit/sanshayaspad/gadbad ahe/ahe_ka/vatte/vattoy
konitari/eka_mansane/anolkhi_mansane MONEY/NUM pathvale/pathavle/takle khare_ahet_ka/ani_rokh_magtoy/barobar_ka/chukun/-
MONEY/NUM/chhellu/koi/kai nu/- payment/paisa barabar/sachu/sacha/khotu/surakshit/shankaspad/garbad che/che_ne/lage_che
koie/ek_manase/ajanya_manase/koike MONEY/NUM moklya/moklyu/nakhya sacha_che/ane_rokda_mange_che/barabar_che/bhul_thi/-`,
  "cust.lapsed": `
which/what/who regulars/customers/people/households/families/- stopped_coming/have_stopped_coming/are_missing/disappeared/not_coming/dont_come_anymore/havent_come/left_us/have_disappeared lately/recently/these_days/in_a_while/-
who has/have not_been/not_come/not_visited/disappeared/gone_quiet/stopped lately/recently/for_long/in_a_while/-
lost/missing/old/inactive customers/regulars list/-
kaun/kaun_se/kaunse/kaun_kaun/jo/regular/purane customer/grahak/log/regular/- nahi_aa_rahe/nahi_aaye/aana_band/gayab/gayab_hai/ab_nahi_aate/bahut_din_se_nahi_aaye/chhod_gaye/nahi_dikhte/kho_gaye aajkal/hain/ho_gaye/-
konte/kon/konti/june/regular girhaik/grahak/lok/- yet_nahit/ale_nahit/yaychi_thambli/yayche_band/gayab/disat_nahit/yeinase halli/ahet/zale/zali/-
kaya/kon/juna/regular grahako/grahak/loko/- nathi_aavta/aavta_bandh/nathi_aavya/gayab/dekhata_nathi/aavvanu_bandh hamna/che/thaya/-`,
  "cust.info": `
tell_me_about/show/details_of/history_of/what_about/about PERSON history/details/-/visits/purchases
PERSON history/details/visits/profile/info/purchases -/please
when did/has PERSON last_come/last_visit/come_last/come/visit/been_here recently/lately/last/-
what does/did PERSON usually_buy/buy/take/like/purchase usually/last_time/-
is PERSON a_regular/still_coming/coming_these_days
PERSON ke_baare_mein/ke_bare_me/ka_itihas/ki_jaankari/ki_details batao/dikhao/kya_pata_hai/-
PERSON kab/kitne_din_se/aajkal/aakhri_baar_kab/kitni_baar/kyun aaya/aaye/aayi/nahi_aaye/nahi_aaya/aati/aate/dikh_nahi_rahe/nahi_dikhe tha/thi/the/hain/hai/-
PERSON kya/kya_kya/aksar_kya leta/leti/lete/kharidta/kharidte/le_jate hai/hain/-
PERSON baddal/vishayi/chi_mahiti/yanchyabaddal sanga/sang/dya/dakhva
PERSON kadhi/kiti_divas/halli/shevtche_kadhi/ka ale/ala/ali/alya/ale_nahit/yet_nahi/yet_nahit hote/hoti/hotya/-
PERSON kay/kay_kay/nehmi_kay gheto/ghetat/gheun_jatat/ghete -
PERSON vishe/ni_mahiti/no_itihas kaho/batavo/janavo/apo
PERSON kyare/ketla_divas_thi/hamna/chhelle_kyare/kem aavya/aavyo/aavi/nathi_aavya/nathi_aavta/nathi_aavto/dekhaya_nathi hata/hati/hato/-
PERSON shu/shu_shu/kayam_shu le/lai_jay/kharide/le_che che/-`,
  "cust.top": `
who/which_customer is/are/- my/our/the/- best/top/biggest/most_loyal/most_valuable customer/customers/buyer/regulars/-
who/which_customer spends/buys/purchases/shops the_most/most/more here/from_me/in_my_shop/this_month/-
sabse bada/bade/accha/acche/achhe/purana/pakka customer/grahak/kharidar kaun/kaunsa/batao/mera/- hai/hain/-
kaun/kaunsa_customer sabse_zyada/sabse_jyada kharidta/kharidte/kharch_karta/saman_leta/paise_deta hai/hain/-
mera/mere/apna sabse_bada/sabse_acche/top/best customer/grahak kaun_hai/kaun/-
saglyat/sagalyat/sarvat/maza_sagalyat motha/mothe/changla/changle/juna grahak/girhaik kon/konta ahe/ahet/-
kon/konta_grahak sarvat_jast/saglyat_jast kharedi_karto/gheto/kharch_karto -
sauthi/maro_sauthi moto/mota/saro/sara/juno grahak/gharak kon/kayo che/-
kon/kayo_grahak sauthi_vadhu/sauthi_vadhare kharide/kharidi_kare/kharch_kare che/-`,
  "udhaar.get": `
how_much/what does/do/did PERSON owe/owe_me/have_to_pay/have_pending -/right_now/in_total
PERSON balance/dues/due/credit/outstanding/pending/khata/account/udhaar/bill -/please/how_much
what_is/show/whats PERSON balance/dues/credit/udhaar/account/outstanding/pending_amount -
what_is/how_much_is pending/due/outstanding/left from/with PERSON
PERSON ka/ki/pe/par/se/ke_paas kitna/kitne/udhaar/baaki/hisaab/khata/baki/bill/total/paisa udhaar/baaki/baki/lena/hua/dikhao/batao/kitna/baki_hai/- hai/hain/-
PERSON se/kadun/pasethi kitna/kiti/ketla lena/paise_lene/yene/yayche/levana hai/hain/ahe/ahet/che/-
PERSON chi/che/cha/kade udhari/hishob/khata/baki/paise kiti/dakhva/sang/zale/ahe/baki ahe/ahet/-
PERSON nu/no/ni/pase udhaar/hisab/khatu/baki/paisa ketlu/ketla/batavo/kaho/thayu/baki che/-`,
  "udhaar.list": `
who/who_all/which_customers/everyone_who owes/owe/has_not_paid/have_not_paid/needs_to_pay/has_dues/is_pending me/money/me_money/me_the_most/yet/-
total/all/show/list/show_all/how_much_total udhaar/credit/outstanding/dues/pending/unpaid list/amount/money/customers/in_the_market/-
kis_kis/kiska/kiske/kaun_kaun/sabka/sab/kitne_logon/kin_logon pe/ka/ke/se/- udhaar/baaki/paise/paisa/baki/khata baaki/hai/lena_hai/lene_hain/dikhao/batao/nahi_diye/-
total/kul/pura/market_mein udhaar/baaki/udhari/paisa kitna/kitni/list/batao hai/phasa_hai/-
udhaar/udhari/khate/khata/baaki ki/ka/chi/ni/- list/suchi/yadi/hisaab dikhao/batao/dakhva/dakhav/batavo/bana_do/-
konachi/kona_konachi/konakonachi/konakade/ekun/saglyanchi/kiti_lokanchi udhari/baki/paise/yene baki/kiti/juni/ahe/ahet/dakhva ahe/-
kona/kona_konu/koni_pase/kul/badhanu/ketla_loko_nu udhaar/baki/paisa/levana baki/ketlu/batavo/che/junu che/-`,
  "udhaar.add": `
add/write/put/note/record/enter MONEY/NUM credit/udhaar/- for/on/to/under/against PERSON account/name/tab/-
PERSON took/bought/has_taken/got ITEM/NUM_ITEM/ITEM_and_ITEM/goods_worth_MONEY/MONEY on_credit/on_udhaar/will_pay_later/on_account
PERSON MONEY/NUM credit/pending/udhaar/on_credit write_it/add/note/note_it/-
PERSON TO/ke_khate_mein/ke_naam/ka/pe MONEY/NUM/NUM_ITEM/ITEM udhaar/ka_udhaar/- likho/likh_do/diya/diye/chadha_do/daal_do/likh_lena/likh_lo/note_karo/jodo/de_diya
PERSON BY/- NUM_ITEM/ITEM/MONEY_ka_saman/MONEY/MONEY_ka udhaar/udhaar_mein/udhaar_pe/khate_mein/- liya/li/liye/le_gaya/le_gayi/le_gaye/uthaya likho/hai/baad_mein_dega/-
PERSON TO/chya_khatyat/chya_navavar/che/yanna MONEY/NUM/NUM_ITEM/ITEM udhar/udhari/- liha/lihi/dile/lihun_thev/lihun_theva/taka/nond_kar/dila -
PERSON BY/BY/- NUM_ITEM/ITEM/MONEY_che_saman udhar/udhariver/- ghetla/ghetle/nela/nele/neli -/lihi
PERSON TO/na_khatama/na_name/na MONEY/NUM/NUM_ITEM/ITEM udhaar/- lakho/lakhi_lo/apya/lakhi_do/umero/nondho/apyu -
PERSON BY/- NUM_ITEM/ITEM/MONEY_no_mal udhaar/udhaar_ma lidhu/lidha/lai_gaya/lai_gayo -/lakho`,
  "udhaar.pay": `
PERSON paid/settled/cleared/returned/gave/deposited/has_paid/gave_back/repaid MONEY/NUM/everything/in_full/all_dues/the_full_amount today/just_now/-
got/received/collected/took MONEY/NUM from PERSON today/just_now/for_his_udhaar/-
PERSON BY/BY/- MONEY/NUM/poora/pura_paisa/saara/sab diye/de_diye/diya/de_diya/chuka_diye/chukaye/jama_kiye/jama_kiya/de_gaye/de_gaya/lauta_diye/bhar_diye/wapas_kiye -/aaj/hai
PERSON se/ke/ka MONEY/NUM mile/mila/aaye/jama_karo/jama_kar_lo/wasool_hue/le_liye/jama -
PERSON BY/BY/- MONEY/NUM/purna/sagle dile/dila/jama_kele/parat_kele/bharle/deun_gele/chukavle/fedle -/aaj
PERSON kadun MONEY/NUM milale/ale/jama_kar/ghetle -
PERSON BY/BY/- MONEY/NUM/pura/badha apya/api_gaya/jama_karya/chukavya/bhari_didha/pachha_apya/api_didha -/aaje
PERSON pasethi MONEY/NUM malya/aavya/jama_karo/lidha -`,
  "udhaar.remind": `
remind/ask/tell/message/send/write/draft PERSON to_pay/for_the_money/about_the_dues/about_payment/a_reminder/a_message/for_payment politely/nicely/-
send/write/draft/make a/- reminder/message/payment_reminder/note to/for PERSON politely/about_his_dues/-
PERSON TO/se paise/payment/udhaar/baaki/- ka/ke_liye/ki/- reminder/message/msg/yaad/yaad_dilana/yaad_dila_do/yaad_dilao bhejo/likho/bana_do/dilao/dila_do/karo/taiyar_karo/-
PERSON TO/se bolo/kaho/keh_do/bol_do/likho paise/paisa/udhaar de_de/de_dein/lauta_de/chuka_do/dene_ko/wapas_kare/bhar_do
PERSON TO/TO/chya paishachi/udharichi/- athvan/reminder/message/nirop kar/kara/liha/pathva/de/dya/banva
PERSON TO paisa/udhaar/- nu/mate/- yaad/reminder/message/sandesho karavo/lakho/moklo/banavo/apo/apavo`,
  "order.read": `
hi/hello/please/pls/bhaiya/uncle/- send/pack/give/need/want/i_need/i_want/keep_ready NUM_ITEM_NUM_ITEM/NUM_ITEM_and_NUM_ITEM/NUM_ITEM_NUM_ITEM_and_NUM_ITEM please/today/for_home/by_evening/-
order/new_order/customer_order/list: NUM_ITEM NUM_ITEM NUM_ITEM/-
bhaiya/bhai/uncle/ghar_pe/- NUM_ITEM_NUM_ITEM/NUM_ITEM_aur_NUM_ITEM/NUM_ITEM_NUM_ITEM_aur_NUM_ITEM bhej_do/dena/de_do/pack_kar_do/chahiye/bhejna/bhijwa_do/packet_karo/rakh_do
NUM_ITEM_NUM_ITEM/NUM_ITEM_ani_NUM_ITEM/NUM_ITEM_NUM_ITEM_ani_NUM_ITEM pathva/dya/pahije/pathvun_dya/havay/pack_kara/-
NUM_ITEM_NUM_ITEM/NUM_ITEM_ane_NUM_ITEM/NUM_ITEM_NUM_ITEM_ane_NUM_ITEM moklo/apo/joiye/mokli_do/pack_karo/api_do/-`,
  "day.close": `
close/closing/end/finish/shutting/shut the/- day/shop/counter now/for_today/-
closing/shop_closed/closed_for_today/day_end/counted/total cash/- NUM/MONEY cash/in_cash/in_the_box/in_hand/in_the_drawer/today and_ITEM_finished/ITEM_over/ITEM_got_over/-
aaj/aaj_ka/total/galle_mein/gina cash/nakad/galla/rokda NUM/MONEY hai/hua/rakha/rakh_diya/nikla/gina ITEM_khatam/aur_ITEM_khatam/-
dukaan/din/hisaab/galla band/close kar/karo/karte/kar_diya raha_hu/do/hain/hai/-
aaj/aajchi/gallyat/ekun rokh/cash/galla NUM/MONEY ahe/zala/zali/mojla/mojli ITEM_sampla/ani_ITEM_sampli/-
dukan/divas/hishob band karto/kartoy/kara/kar/kela ahe/-
aaje/aajni/gallama/kul rokda/rokad/cash NUM/MONEY che/thaya/ganya/ganyu ITEM_khalas/ane_ITEM_khatam/-
dukan/divas/hisab bandh karu/karo/karie/karyu chu/che/chie/-`,
  "undo.last": `
undo/cancel/delete/remove/reverse/take_back/scrap that/it/this/the_last_one/last_entry/the_last_entry/the_entry_i_just_made/what_i_just_wrote -/please
oops/sorry/no_no/arre/- wrong/mistake/i_made_a_mistake/that_was_wrong/wrong_entry/that_is_not_right undo_it/take_it_back/remove_it/-
arre/oh/sorry/- galat/galti/galti_se/galat_entry/galat_likh ho_gaya/ho_gayi/diya/gaya/likh_diya/daal_di hatao/wapas_lo/mita_do/-
abhi/pichhli/last/aakhri/jo_likha wala/entry/jo_likha/likha_hua/- hatao/hata_do/mita_do/cancel_karo/wapas_lo/delete_karo/radd_karo -
are/arere/- chukla/chukle/chukicha/chukiche/chuk/chukichi_nond zala/zali/zale/lihila/lihile/- kadhun_tak/pusun_tak/radda_kar/-
shevtchi/atta_lihilela/magchi nond/entry/- kadhun_tak/kadhun_taka/pusun_tak/khodun_taka/radda_kara -
are/- bhul/khotu/khoti_nondh thai/thai_gai/lakhyu/lakhai_gayu kadhi_nakho/pachhu_lo/rad_karo/-
chhelli/hamna_lakhyu_te/chhello nondh/entry/- kadhi_nakho/rad_karo/pachhi_lo/bhusi_nakho -`,
  "expense.add": `
paid/spent/gave/note/i_paid MONEY/NUM for/on/as/to electricity/rent/tempo/transport/petrol/salary/tea/repair/auto/shop_rent/light_bill/cleaning/helper today/-
electricity_bill/light_bill/shop_rent/rent/salary/tempo/petrol/repair/tea/transport MONEY/NUM paid/given/spent/- today/-
bijli_bill/bijli_ka_bill/light_bill/lait_bill/kiraya/dukaan_ka_kiraya/petrol/tempo/chai/chai_pani/mazdoori/pagaar/repairing/bhada/safai mein/ka/ke/pe/- MONEY/NUM diya/diye/bhara/bhare/gaye/gaya/kharch_hue/kharch_kiye/lage/kharcha/laga aaj/-
MONEY/NUM petrol/chai/kiraya/tempo/bijli/mazdoori/pagaar/auto mein/pe/ke/ka/- diye/gaye/kharch/lage/kharch_hue/diya -
light_bill/lait_bill/veej_bill/bhada/dukanacha_bhada/petrol/chaha/tempo/pagar/majuri var/sathi/che/- MONEY/NUM dile/dila/dila/bharla/bharle/gele/kharch_zale/kharch -
light_bill/lait_bill/bhadu/dukannu_bhadu/petrol/chaa/tempo/pagar/majuri ma/na/nu/- MONEY/NUM apya/apyu/bharyu/bharya/gaya/kharch_thaya/kharchya -`,
  "expense.list": `
show/list/what_are/how_much_are/total/see my/the/all/- expenses/spending/costs/expense this_month/today/last_month/this_week/-
how_much/what did_i/have_i/do_i/did_we spend/spent this_month/last_month/today/on_the_shop/in_total/this_week/-
kitna/total/kul/mera/dukaan_ka kharcha/kharch/kharche hua/ho_raha/hai/dikhao/batao/kitna_hua is_mahine/aaj/mahine_ka/is_hafte/pichle_mahine/-
is_mahine/aaj/pichle_mahine/mahine ka/ke/- kharcha/kharche/kharch kitna/dikhao/batao/list/- hua/hai/-
ya_mahinyat/aaj/magchya_mahinyat/ekun/dukanacha kiti/- kharch kiti/zala/dakhav/dakhva/sang/cha zala/-
aa_mahine/aaje/gaya_mahine/kul/dukanno ketlo/- kharch/kharcha/kharcho thayo/batavo/ketlo/kaho/che -`,
  briefing: `
what/anything/whats needs_my_attention/should_i_know/should_i_do/is_important/do_i_need_to_do/is_urgent/are_the_important_things/to_do today/now/this_morning/-
give_me/show/read/- todays/the/my/- report/summary/briefing/plan/to_do_list/priorities today/-
aaj/aaj_ke/aaj_ka/abhi kya_kya/kya/zaroori/important/khaas/main karna/kaam/karu/report/baat/hai karna_hai/hai/batao/hain/-
subah/aaj/din ki/ka report/haal/plan/khabar/briefing do/batao/sunao/-
aaj/aajchi/aajche/sakalcha kay_kay/kay/mahattvachi/mahatvache/mukhya karaycha/kaam/kama/kame/karu/ahval/goshti ahe/ahet/sang/-
aaje/aajna/aajnu/savarno shu_shu/shu/agatyana/mahatvana/mukhya karvanu/kaam/karu/report/vat che/kaho/batavo/-`,
  greet: `
hello/hi/hey/good_morning/good_evening/namaste/namaskar/ram_ram/kem_cho/jai_shri_krishna galla/bhai/ji/there/sir/-`,
  thanks: `
thanks/thank_you/thank_you_so_much/shukriya/dhanyavaad/aabhar/great/nice_work/good_job/badhiya/bahut_accha/shabash/mast/chhan/khup_chhan/saras/bahu_saras bhai/galla/ji/yaar/-`,
  smalltalk: `
who/what are you/are_you_really/exactly -/really
what_is_your_name/are_you_a_robot/are_you_human/how_are_you/how_is_it_going/tell_me_a_joke/who_made_you/do_you_sleep today/-
tum/aap/tu/tera/tumhara/aapka kaun_ho/naam_kya_hai/kaise_ho/kya_ho/robot_ho_kya/insaan_ho/kya_haal_hai/kisne_banaya -
tu/tumhi/tuza/tumcha kon/kasa/kase/nav_kay ahes/ahat/ahe -
tame/tu/taru/tamaru kon/kem/naam_shu cho/che/chhe -`,
  help: `
what/how can/do you/i do/help/use/do_for_me/help_with/ask you/this/this_app/me/-
help/guide/help_me/features/show_me_how/how_does_this_work me/please/-
aap/tum/tu/yeh/yeh_app/isse kya/kya_kya/kaise/kaam_kaise kar_sakte/kar_sakta/karte/madad/use_kare/chalega/karna/pooch_sakta ho/hai/hain/karoge/hu/-
madad/help/madat karo/chahiye/kara/pahije/joiye/karjo -
tu/tumhi/he/he_app kay/kay_kay/kasa karu/karta/vaprayche/chalta shakta/shaktos/shaktes/ka/ahe/-
tame/tu/aa/aa_app shu/shu_shu/kevi_rite kari/karo/vaparvu/chale shako/shake/cho/che/-`,
  limits: `
can_i/should_i/how_do_i/help_me/where_can_i get_a_loan/take_a_loan/invest/buy_shares/file_gst/pay_tax/file_my_return/save_tax/reduce_my_tax/sue_him/file_a_police_case -/please
which/what medicine/dose/tablet/syrup for/should_i_give/is_good_for/can_i_take fever/cough/headache/a_child/stomach_pain/cold/sugar/bp
is_it_safe/is_this_medicine_safe/can_i_give for/to a_child/kids/pregnant_woman/my_mother -
loan/lon/karza/karz/udhaar_bank_se/gst/tax/income_tax/share/shares/lottery kaise/kahan_se/kitna/kab milega/chahiye/lu/bharu/lagega/kharidu/bharna_hai/bharte_hain/le_sakta_hu/mil_sakta_hai hai/kya/-
bukhar/sar_dard/khansi/pet_dard/sardi/bachche/dard/bp/sugar ke_liye/mein/ki/ko kya/kaunsi/konsi dawai/dawa/goli/syrup/tablet/- du/dena/deni_chahiye/batao/khilau/lu/- hai/-
police/vakil/court/case mein/ko/- kya_karu/jana_chahiye/complaint_kaise/case_kaise_karu/kaise_kare -
karj/loan/lon/tax/taks/gst/shares kasa/kase/kuthe/kiti/kadhi milel/bharaycha/ghyaycha/lagel/milel_ka/ghyave ka/-
tap/khokla/doke_dukhi/potdukhi/lahan_mulala sathi/la konta/konti/kay aushadh/goli/gheu/deu/dyave sang/-
loan/lon/tax/taks/gst/shares kevi_rite/kyathi/ketlo/kyare malshe/bharvo/levay/lagshe/kharidvo che/-
tav/khansi/mathu_dukhe/pet_dukhe/balakne mate/to/- kai/shu dava/goli/apu/apvi/levi kaho/che/-`,
  why: `
why/how_come/explain/show_me_how/how_do_you_know/how_did_you_get_that/where_did_that_come_from/how_did_you_calculate/are_you_sure this/that/-
kyun/kyu/kaise/kaise_pata/kaise_nikala/kahan_se_aaya/kis_hisaab_se/pakka/samjhao yeh/ye/bola/chala/-/hai
ka/kasa/kase/kuthun/kashavarun he/kadhla/kala/ala/mhantos -
kem/kevi_rite/kyathi/shana_parthi aa/kadhyu/khabar/aavyu/kaho_cho -`,
  "settings.lang": `
speak/talk/reply/answer/switch/change/can_you_talk/can_you_speak/please_speak in/to/language_to/in_the LANG -/please/now
LANG mein/me/madhye/ma/- bolo/baat_karo/batao/jawab_do/bola/bol/likho/samjhao/bolje -
LANG -/please
bhasha/language badlo/change_karo/badla/badal/badlavo -`,
  "settings.speed": `
speak/talk/go/say_it/read slower/slowly/faster/more_slowly/a_bit_slower/quickly/slow_down/speed_up -/please
thoda/zara/bahut/- dheere/dhire/aaram_se/jaldi/tez/fatafat bolo/bol/boliye/baat_karo/bolna -
jara/thoda/- halu/savkash/lavkar/patpat bol/bola/bolshil -
jara/thodu/- dhime/dhire/zadap_thi/jaldi bolo/bol/bolje -`,
  "settings.voice": `
stop/start/turn_off/turn_on/mute/unmute/dont/switch_off/switch_on talking/speaking/the_voice/voice/the_sound/reading/speak/sound/reading_aloud -/please
awaaz/bolna/voice/sound band/chalu/off/on/mute karo/kar_do/kar/karna/kijiye -
chup/chup_ho_jao/chup_raho/khamosh/mat_bolo/shant -
awaj/bolna/bolne/voice band/chalu/suru kar/kara/theva/thev -
awaj/bolvanu/avaj/voice bandh/chalu/sharu karo/kari_do/rakho/kar -`,
  /* Things Galla is not for. Without these it would force every sentence into a shop question. */
  unknown: `
what_is_the/how_is_the/tell_me_the weather/temperature/cricket_score/match_score/news/time/capital_of_france/meaning_of_life today/now/-
who won/will_win/is_playing the_match/the_election/the_world_cup/ipl/today -
play/sing/open/start/show me/- a_song/music/a_movie/youtube/a_video/instagram/a_game/facebook -/please
book/order me/- a_cab/a_ticket/a_train_ticket/a_flight/a_movie_ticket/a_hotel for_tomorrow/-
write/tell_me a_poem/a_story/an_essay/my_homework/a_letter/some_code -/about_the_moon
call/message/phone my_mother/my_wife/the_doctor/the_police/my_brother -/now
how_do_i cook/learn/lose/fix/drive rice/english/weight/my_phone/a_car -
aaj mausam/match/news/khabar/tapman kaisa/kya/kaun/kaisi hai/jeeta/khel_raha_hai/-
ek/koi/mast gaana/kahani/kavita/film/chutkula sunao/chalao/dikhao/likho -
cricket/match/chunav/film/ipl mein/ka kaun/kya/score jeeta/hua/jeetega/hai/batao -
mummy/papa/bhai/doctor/didi ko call/phone laga_do/karo -
aaj/udya havaman/match/batmya/tapman kasa/kay/kashya ahe/ahet/-
aaje/kale havaman/match/samachar/tapman kevu/shu/kevo che/-
gana/gaan/geet/goshta/varta/kavita lav/sang/laga/mhan/sambhlav/vagadi -
train/bus/flight/ticket ka/ki/cha/ni/- time/book/kab/kadhi/kyare hai/karo/ahe/che/-
taj_mahal/mumbai/delhi/india/modi/sachin kahan/kaun/kya/kab/where/who hai/is/- -`,
};
