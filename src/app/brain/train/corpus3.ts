/* The rest of an owner's day: things to remember, what the shop owes, losses, expiry, the helper, money for
   home, profit and how the shop is doing. Same notation as corpus.ts. */
import type { IntentId } from "../nlu.ts";

export const DAY: Partial<Record<IntentId, string>> = {
  "note.add": `
remind_me/remember/please_remember/dont_let_me_forget/make_a_note/note_down/put_a_reminder to/that_i_have_to/- call/pay/visit/meet/collect_from/go_to/talk_to the/- plumber/electrician/bank/landlord/school/doctor/ca/bijli_office/gas_man tomorrow/DAY/on_the_NUM/next_week/at_NUM/-
i_have_to/i_need_to/i_must/have_to/need_to/got_to call/pay/visit/meet/go_to/talk_to/renew/repair/clean the/- plumber/electrician/bank/landlord/licence/fridge/shutter/scale tomorrow/DAY/on_the_NUM/next_week
yaad_dilana/yaad_rakhna/yaad_dila_dena/yaad_karwana/bhoolna_mat/bhulne_mat_dena/note_kar_lo/likh_lo kal/DAY_ko/NUM_tarikh_ko/parso/agle_hafte/shaam_ko/- bank_jana/bijli_ka_bill_bharna/kiraya_dena/gas_wale_ko_bulana/fridge_theek_karwana/taraju_check_karwana/licence_renew_karna hai/-
kal/DAY_ko/NUM_tarikh_ko/parso/agle_hafte/shaam_ko/subah bank_jana/bijli_ka_bill_bharna/kiraya_dena/gas_wale_ko_bulana/fridge_theek_karwana/taraju_check_karwana/licence_renew_karna/bachche_ki_fees_bharna/shaadi_mein_jana hai/hai_yaad_rakhna/hai_yaad_dilana/hai_bhoolna_mat
PERSON DAY_ko/NUM_tarikh_ko/kal/parso/agle_hafte/next_week/on_DAY/tomorrow paise/udhaar/baaki/hisaab/MONEY/- dega/denge/degi/de_dega/de_denge/chuka_dega/will_pay/will_clear/will_give/denar/detil/aapshe/chukavshe -
PERSON ne/- bola/kaha/said/promised/vaada_kiya/told_me hai/ki/he_will/- kal/DAY_ko/NUM_tarikh_ko/agle_hafte/tomorrow/on_DAY pay/paise_dega/paise_denge/de_dega/clear_karega/lautayega -
PERSON ke_liye/sathi/mate/for kal/DAY_ko/NUM_tarikh_ko/tomorrow/on_DAY NUM/- ITEM rakhna_hai/alag_rakhna/nikal_ke_rakhna/thevaycha_ahe/thevun_dya/rakhvanu_che/keep/set_aside/pack_karke_rakhna -
PERSON chahiye/wants/needs/ko_chahiye/la_pahije/ne_joiye NUM/- ITEM kal/DAY_ko/NUM_tarikh_ko/tomorrow/on_DAY rakh_dena/yaad_rakhna/yaad_dilana/dont_forget/visru_nako/yaad_rakhje
udya/DAYi/NUM_tarkhela/parva/pudhchya_athvadyat/sandhyakali bankela_jaycha/lightcha_bill_bharaycha/bhade_dyaycha/gaswalyala_bolvaycha/fridge_duruast_karaycha ahe/ahe_athvan_kar/ahe_lakshat_thev
kale/DAYe/NUM_tarikhe/parmdivse/aavta_athvadiye/sanje bank_javanu/light_bill_bharvanu/bhadu_aapvanu/gaswala_ne_bolavvano/fridge_theek_karavvanu che/che_yaad_karavje/che_yaad_rakhje`,
  "note.list": `
what/anything did_i_ask/did_i_tell/was_i_supposed/am_i_supposed/do_i_have to/you_to/you - remember/do/note/keep_in_mind today/tomorrow/this_week/-
show/read/tell_me/whats_in my/the/all_my reminders/notes/list/to_do/todo_list/promises today/for_today/for_tomorrow/this_week/-
aaj/kal/is_hafte/- kya_kya/kya/kaunsa_kaam yaad_rakhna/yaad_dilana/karna/baaki/note_kiya tha/hai/hain -
kuch/koi_kaam bhool/reh/chhoot to_nahi_raha/to_nahi_gaya/raha_hoon/gaya_kya main/mein/-
mere/apne/saare/aaj_ke reminder/reminders/note/notes/kaam/vaade dikhao/batao/sunao/bolo/padho -
kis_kis_ne/kisne/kaun paise/udhaar/- dene_ka/dene_ko/ka vaada_kiya/bola/kaha/vaada_kiya_tha hai/tha/-
kiske/kis_kis_ke/kaunse/kal_ke order/saman/maal rakhna/rakhne/alag_rakhna/nikalna hai/hain/tha
who/which_customers promised/said/told_me to_pay/they_will_pay/they_would_pay today/tomorrow/this_week/-
aaj/udya/- kay_kay/kay lakshat_thevaycha/karaycha/athvan_karaychi ahe/hota/hote -
aaje/kale/- shu_shu/shu yaad_rakhvanu/karvanu/yaad_karavvanu che/hatu -`,
  "note.done": `
bijli_ka_bill/kiraya/gas_ka_kaam/bank_ka_kaam/fees/licence/fridge/reminder/woh_kaam ho_gaya/kar_diya/bhar_diya/de_diya/nipat_gaya/khatam/theek_ho_gaya/hata_do/nikal_do -
i/- paid/called/did/finished/completed/sorted/renewed the/that/- electricity_bill/rent/bank_work/job/task/reminder/plumber/licence -/already/today
remove/delete/tick_off/cross_off/clear that/this/the/first/last/- reminder/note/job/one/task -
lightcha_bill/bhada/te_kaam/bankecha_kaam zala/bharla/kela/dila/zale -
light_bill/bhadu/e_kaam/bank_nu_kaam thai_gayu/bhari_didhu/kari_didhu/aapi_didhu -`,
  "owe.add": `
SUP ka/ke/- MONEY/NUM ka/ke/- bill/maal/saman/udhaar aaya/liya/baaki/hai/chadha/udhaar_pe_liya/khate_mein_likho -/hai
SUP ko/- MONEY/NUM dena/dene/baaki/udhaar hai/hain/baaki_hai/rah_gaya -/NUM_tarikh_ko/DAY_ko/agle_hafte
i/we owe/have_to_pay/must_pay/need_to_pay SUP MONEY/NUM -/by_DAY/next_week/on_the_NUM
took/bought/received/got goods/stock/material worth/of MONEY/NUM from SUP on_credit/unpaid/to_pay_later/on_udhaar
SUP bill/invoice/challan of/for/- MONEY/NUM due/unpaid/pending/not_paid_yet/came/arrived -/DAY/on_the_NUM
SUP cha/che/- MONEY/NUM cha/che/- maal/bill udhaar_ghetla/ala/baki_ahe/dyaycha_ahe -
SUP no/nu/na/- MONEY/NUM no/nu/na/- maal/bill udhaar_lidho/aavyo/baki_che/aapvanu_che -`,
  "owe.pay": `
SUP ko/ka/- MONEY/NUM diye/de_diye/diya/chukaye/chuka_diye/bheje/payment_kiya/transfer_kiye/cash_diye -/aaj/kal
paid/gave/settled/cleared/transferred/sent SUP/the_SUP MONEY/NUM -/today/yesterday/in_cash/by_upi
SUP ka/ke hisaab/bill/baaki/payment/purana_bill chuka/clear/bhar/poora/de diya/kar_diya/ho_gaya -/MONEY
paid/cleared/settled SUP bill/dues/account/balance/in_full -/today/MONEY
SUP la/na MONEY/NUM dile/fedle/pathavle/bharle -/aaj/kal
SUP ne MONEY/NUM aapya/chukavya/mokalya/bharya -/aaje/kale`,
  "owe.list": `
how_much/what do_i/do_we/did_i owe/have_to_pay/need_to_pay/still_owe suppliers/stockists/distributors/SUP/everyone/in_all -/this_week/now
who/whom/which_supplier/which_bill do_i_owe/do_we_have_to_pay/is_due/is_overdue/should_i_pay_first/needs_payment -/this_week/tomorrow/today
mujhe/humein/mereko/apne_ko kisko/kis_kis_ko/SUP_ko/stockist_ko kitna/kitne/kab_tak/kya dena/dene/chukana/bharna hai/hain/baaki_hai -
kisko/kis_kis_ko/SUP_ko/supplier_ko/company_ko kitna/kitne/kab dena/dene/chukana baaki/hai/hain/baaki_hai -
kaunsa/kaunse/kis_supplier_ka/SUP_ka bill/bills/payment/hisaab baaki/bharna/dena/pending/late/pehle_dena hai/hain/reh_gaya -
mera/mere_upar/hamara/dukaan_pe/dukaan_ka udhaar/karza/bakaya/dena/kitna_udhaar kitna/kiska/kul_kitna hai/chadha_hai/ho_gaya -
supplier/stockist/distributor/bill dues/payments/payables/outstanding/due_list/list -/show/batao/dikhao/this_week
mala/amhala/- konala/kona_konala/SUP_la/stockist_la kiti/kadhi dyayche/bharayche ahet/baki_ahet -
mare/amare/- kone/kone_kone/SUP_ne/stockist_ne ketla/kyare aapvana/chukavvana/bharvana che/baki_che -`,
  profit: `
how_much/what profit/did_i_actually_earn/did_i_really_make/was_left/is_left_after_expenses/net_income/do_i_take_home -/today/this_month/this_week/yesterday/last_month
what_is/tell_me/show my profit/net_profit/margin/actual_earning/real_income -/today/this_month/last_month
sab/saara/- kharcha/kharche/maal_ka_paisa/udhaar nikal/kaat/ghata/hata ke/kar/kar_ke kitna/kya bacha/bachta/bachega/kamaya hai/-
aaj/is_mahine/is_hafte/pichle_mahine/kal/- kitna/kitni munafa/fayda/bachat/asli_kamai/kamai_haath_mein hua/hui/aaya/hai/raha -
haath/jeb/ghar mein kitna/kitne/kya bacha/bachta/aata/aaya/bachte hai/hain/- -/mahine_mein/roz
main/- fayde/nuksan/munafe/ghate mein hoon/chal_raha_hoon/hai/ho_raha ya/ki/- nuksan/nahi/fayde mein/-
which/what item/product/thing/goods gives/has/makes/earns the_most/best/highest/more profit/margin/money_for_me
kis/kaunse/kisme/kaunsi item/cheez/maal/saman mein/pe/se/- sabse_zyada/zyada/best munafa/margin/fayda/bachat hai/milta_hai/-
kiti/kay nafa/fayda/kamai_uarli/shillak_rahile zala/zali/hoto/ahe -/aaj/ya_mahinyat
ketlo/shu nafo/faydo/kamani/bachat thayo/thai/thay/che -/aaje/aa_mahine`,
  "loss.add": `
NUM/- ITEM toot/phoot/gir_ke_toot/leak_ho/kharab_ho/sad/gal/barbaad_ho/expire_ho/chuhe_kha gaye/gaya/gayi/chuke_hain -/aaj/kal
NUM/- ITEM broke/got_broken/leaked/went_bad/got_spoilt/spoiled/rotted/expired/got_damaged/were_stolen/went_missing/fell_and_broke -/today/yesterday
NUM/- ITEM chori_ho_gaye/chori_ho_gaya/gayab/kam_nikle/phenkna_pada/phenk_diye/fekne_pade/bekar_ho_gaye/kharab_nikla -
throw_away/threw_away/had_to_throw/write_off/remove NUM/- ITEM it_is_spoilt/they_are_bad/expired/damaged/-
NUM/- ITEM futle/tutle/kharab_zale/sadle/expire_zale/fekun_dile/chorila_gele/leak_zale -/aaj/kal
NUM/- ITEM futi_gaya/tuti_gaya/bagdi_gaya/kharab_thaya/sadi_gaya/expire_thaya/feki_didha/chorai_gaya -/aaje/kale
ghar/ghar_ke_liye/ghari/ghare NUM/- ITEM le_gaya/le_gaye/le_gayi/liya/nela/nele/lai_gayo -`,
  "loss.list": `
how_much/what stock/goods/maal/- did_i_lose/was_wasted/got_spoilt/was_damaged/went_waste/broke/expired -/this_month/this_week/today
kitna/kya_kya/kaunsa maal/saman/- kharab/toota/barbaad/waste/nuksan/expire/phenka hua/gaya/ho_gaya -/is_mahine/is_hafte/aaj
kitne/kitna ka/- nuksan/loss/wastage hua/ho_gaya/raha -/is_mahine/is_hafte/aaj
what/which_goods can_i/should_i/do_i_have_to return/give_back/send_back/replace to/with/- SUP/the_stockist/the_company/-
SUP/stockist/company/supplier ko/se kya/kaunsa_maal/- wapas/return/replace/badal karna/dena/karwana/lena hai/-
kharab/expired/toota_hua/damage/purana maal/saman wapas/return/badli kaise/kya/kisko/kab karna/karun/dena hai/hoga/-
kiti/kay nuksan/maal_kharab/maal_vaya zala/gela -/ya_mahinyat
ketlu/shu nuksan/maal_kharab/bagad thayu/thayo -/aa_mahine`,
  "expiry.add": `
ITEM ki/ka/- expiry/date/expiry_date/last_date DAY/NUM_tarikh/kal/NUM_march/agle_hafte/agle_mahine hai/ki_hai/tak_hai -
ITEM kal/DAY_ko/NUM_tarikh_ko/agle_hafte/agle_mahine/parso expire/kharab/khatam_date hoga/hogi/honge/ho_jayega/ho_jayenge -
NUM/- ITEM expires/will_expire/is_expiring/is_good_only_till/best_before/must_be_sold_by/use_by tomorrow/DAY/on_DAY/on_the_NUM/next_week/next_month
ITEM DAY_paryant/udya/NUM_tarkhela/pudhchya_athvadyat expire_honar/kharab_hoil/mudat_sampel/expire_hoil -/ahe
ITEM DAY_sudhi/kale/NUM_tarikhe/aavta_athvadiye expire_thashe/kharab_thashe/mudat_puri_thashe -/che`,
  "expiry.list": `
what/which_items/which_goods/anything is/are/- expiring/going_to_expire/near_expiry/close_to_expiry/about_to_go_bad/expiring_soon -/this_week/this_month/soon/today
kaunsa/kya/kya_kya/kaunse/koi maal/saman/item/- expire/kharab/purana hone_wala/hone_ko/ho_raha/hone_wale hai/hain/- -/is_hafte/jaldi
kis_kis_ki/kis_cheez_ki/kiski/kaunse_maal_ki expiry/date/tarikh paas/najdeek/aa_rahi/nikal_rahi/khatam_hone_wali/kab hai/-
expiry/expiry_date/near_expiry/expiry_wala list/maal/check/dikhao/batao/saman -/karo/please
kay/konta/kuthla maal/saman/vastu/- expire/kharab honar/hotoy/honyachya_margavar ahe/- -
shu/kayo/kai maal/vastu/- expire/kharab thavano/thavanu/thai_rahyo che/- -`,
  "staff.add": `
helper/ladke/staff/chhotu/PERSON/UNK/karigar/naukar ko/ki/- MONEY/NUM advance/pagaar/salary/tankhwah/peshgi/majdoori diya/di/diye/de_di/likho/de_diya -
gave/paid/give helper/the_boy/staff/worker/UNK/PERSON MONEY/NUM advance/salary/wages/as_advance/his_salary/pay -/today
MONEY/NUM advance/salary/pagaar/tankhwah helper/ladke/staff/UNK/chhotu ko/- diya/di/diye/de_di -
advance/salary/pagaar MONEY/NUM helper/ladke/staff/UNK ko/- -/diya/di
helper/mulala/mulgyala/UNK/kamgarala MONEY/NUM advance/uchal/pagaar dila/dile/dili -
helper/chokra/chokrane/UNK/karigar ne/- MONEY/NUM upad/advance/pagaar aapyo/aapya/didho -`,
  "staff.leave": `
helper/ladka/staff/UNK/chhotu/karigar/worker/the_boy aaj/kal/NUM_din/- nahi_aaya/nahi_aayega/chutti_pe_hai/chhutti_par/gayab_hai/nahi_aayi -
helper/the_boy/staff/UNK/worker/my_helper is_on_leave/did_not_come/is_absent/took_a_day_off/wont_come/is_off/took_leave today/tomorrow/for_NUM_days/yesterday/-
helper/ladke/staff/UNK/chhotu ne/ki aaj/kal/NUM_din/- ki/- chutti/chhutti/leave li/maari/le_li/hai/lagao -
helper/mulga/UNK/kamgar aaj/kal/- ala_nahi/yenar_nahi/suttivar_ahe/rajevar_ahe/gairhajar_ahe -
helper/chokro/UNK/karigar aaje/kale/- aavyo_nathi/nahi_aave/raja_par_che/gerhajar_che -`,
  "staff.list": `
how_much/how_many_days/what advance/salary/leave/holidays/off_days/pay did_i_give/has/is_left_for/did/does helper/the_boy/staff/UNK/my_worker take/have/get/- -/this_month
helper/ladke/staff/UNK/chhotu ka/ke/ki/ne hisaab/advance/kitni_chutti/kitna_advance/pagaar/salary/kitna_dena/kitni_chhutti_li batao/hai/hua/liya/baaki_hai/li -/is_mahine
helper/ladke/staff/UNK ko/ne is_mahine/ab_tak/abhi_tak/kul kitna/kitne/kitni advance/paisa/pagaar/chutti diya/liya/li/di/hua hai/-
staff/helper/worker account/hisaab/record/salary_account/attendance/khata -/this_month/dikhao/show/batao
helpercha/mulacha/UNKcha/kamgaracha hisheb/hishob/pagaar/advance kiti/sang/kay/zala ahe/- -
helper_no/chokra_no/UNK_no/karigar_no hisaab/pagaar/upad ketlo/kaho/ketla che/thayo -`,
  "home.take": `
ghar/ghar_ke_liye/ghar_kharch/biwi_ko/wife_ko/bachchon_ke_liye/apne_liye/khud_ke_liye ke_liye/- MONEY/NUM nikale/liye/diye/le_liye/nikala/le_gaya -/galle_se/aaj
galle_se/dukaan_se/cash_se MONEY/NUM ghar_ke_liye/ghar_kharch_ke_liye/ghar/apne_liye/wife_ko nikale/liye/diye/le_gaya/bheje -
took/took_out/withdrew/used/gave MONEY/NUM for/from_the_shop_for/for_my/to_my home/house/family/wife/personal_use/home_expenses/kids -/today
MONEY/NUM ghar_ke_liye/ghar_kharcha/gharasathi/ghar_mate/for_home/home/for_house -/nikale/kadhle/lidha/likho
gharasathi/gharkharchala/baykola/mulansathi MONEY/NUM kadhle/dile/ghetle/nele -
ghar_mate/gharkharch_mate/patni_ne/potana_mate MONEY/NUM lidha/kadhya/aapya/lai_gayo -`,
  "shop.health": `
how_is/hows/how's my/the/- shop/store/business/dukaan doing/going/running/performing -/this_month/these_days/overall
give_me/show_me/tell_me a/the/- report/summary/overview/health_check/picture of/on/- the_shop/my_business/this_month/the_dukaan
dukaan/dhandha/business/kaam/shop kaisa/kaisi/kaise/theek/sahi chal/ja raha/rahi hai/hai_kya -/aajkal/is_mahine/overall
dukaan/shop/business/dhandhe ki/ka haalat/haal/report/report_card/tabiyat/score kaisi/kaisa/kya/dikhao/batao hai/- -
dukaan/dhanda kasa/kashi/kase chalu/chalay/chalta ahe/- -/hya_mahinyat
dukaan/dhandho kevi/kevo/kem chale/chali che/rahi_che/rahyo_che -/aa_mahine`,
  "shop.stuck": `
where/why/in_what is/has/- my/the/all_my/shop's money/cash/capital/paisa stuck/gone/blocked/locked/tied_up/sitting -/in_the_shop
mera/mere/dukaan_ka/saara/itna paisa/paise/cash/punji/rakam kahan/kisme/kis_cheez_mein/kidhar phansa/atka/ruka/laga/gaya/phasa hai/hua_hai/-
paisa/cash/haath_mein_paisa kyun/kyon nahi_bachta/nahi_dikhta/nahi_rehta/khatam_ho_jata/tight_rehta hai/- -
why/how_come do_i/is_there/am_i never_have/always_short_of/no/short_of cash/money -/in_hand/even_when_sales_are_good
maza/majha/dukanacha paisa/paise kuthe/kashat adakla/aduklele/gela ahe/ahet -
maru/mara/dukan_nu paisa/rakam/mudi kya/shema fasaya/atkya/rokaya che/- -`,
  "shop.quiet": `
why/how_come/what_happened is/are/- today/it/sales/business/the_shop/this_week so/- slow/quiet/dull/low/down/dead/less/empty -/today
aaj/abhi/is_hafte/subah_se/- dhandha/bikri/sale/dukaan/grahak/kaam itna/itni/- kam/manda/thanda/thandi/slow/dheela/khaali kyun/kyon/kaise/kis_wajah_se hai/ho_gaya/-
grahak/customer/log kyun/kyon/kahan nahi_aa_rahe/kam_aa_rahe/chale_gaye/kam_ho_gaye hain/hai/- -/aaj/aajkal
koi/ek_bhi customer/grahak nahi/kam aa_raha/aaya kya_baat_hai/kyun/kya_hua/- -
aaj/- dhanda/vikri/girhaik kami/mand/thand ka/kashamule/kay_zala ahe/- -
aaje/- dhandho/vechan/gharaki ochho/ochhu/mand/thando kem/shu_thayu che/- -`,
  "shop.rivals": `
blinkit/zepto/instamart/dmart/online_apps/supermarket/mall/big_bazaar/the_new_shop is/are/ki_wajah_se/ke_karan/- taking/le_ja_raha/chheen_raha/kha_raha/cheaper_than/selling_cheaper my/mere/- customers/grahak/dhandha/business/me
blinkit/zepto/instamart/dmart/online_wale/mall_wale/naye_dukaan_wale/samne_wali_dukaan se/ko/ke_saamne/- kaise/kya competition/muqabla/ladun/takkar/karun/fight/bachun/karoon -
how/what do_i/can_i/should_i/to compete/fight/deal/do with/against/about blinkit/zepto/dmart/online_shops/quick_commerce/the_supermarket/the_new_shop
log/customer/grahak/people blinkit/zepto/online/dmart/mall se/pe/from mangwa/order_kar/kharid/buying/ja rahe/rahe_hain/le_rahe -/kya_karun
samne/paas/baju/nearby/next_door mein/- nayi/ek_aur/new/dusri dukaan/shop khul_gayi/khuli/opened/aa_gayi kya_karun/ab_kya/what_now/-
blinkit/zepto/dmart/online mule/chya_mule/sathe/same girhaik/dhanda kami/gele/kay_karu/kasa_ladhu zala/zale/- -
blinkit/zepto/dmart/online na_karane/same/samu gharak/dhandho ochha/ochho/shu_karu/kem_ladvu thaya/thayo/- -`,
};
