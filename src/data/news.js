// What a returning hunter is told once after an update, newest first. Every release adds an entry here (tests/unit/news.test.js holds the first one to package.json).
// English like the rest of the game, and Russian behind a button (ru). Short: what changed for the player, no more than six lines.
export const NEWS_KEY = 'lastbell.seen.v1';
export const NEWS = [
  { v: '0.64.0', name: 'A Heart in the Hand', lines: [
    '**She Never Looks Away:** you tear the heart out of the eye and keep it in your fist. New draw, reload and inspect, and it fights you in all of them.',
    '**VICTORIA, the heart revolts.** From 20 kills on it tears at your hand. Press RELOAD in time and the next round is a VERDICT. Too late, and it bites.',
    '**The row has no end** and stays on the screen. From 60 on, eyes open round you: when the twelfth one opens, you are eaten.',
    '**You may swap weapons on a row.** The hunger then waits 35 seconds, not 15, but the eyes multiply.',
    'Less damage from the row, half of it on bosses, more harm to you.',
    'Code **HEARTINHAND**: 25,000 souls and 260 boss coins, once.',
  ], ru: { name: 'Сердце в руке', lines: [
    '**She Never Looks Away:** ты вырываешь у глаза сердце и держишь в кулаке. Новые доставание, перезарядка и осмотр, и везде он сопротивляется.',
    '**VICTORIA, бунт сердца.** С 20 убийств глаз рвётся из руки. Нажми перезарядку вовремя, и следующий патрон станет VERDICT. Не успел: укусит.',
    '**У серии нет потолка**, и счётчик не пропадает. С 60 вокруг открываются глаза: откроется двенадцатый, и тебя съедят.',
    '**На серии можно менять оружие.** Голод тогда ждёт 35 секунд вместо 15, но глаз становится больше.',
    'Урона от серии меньше, на боссах вдвое меньше, по тебе бьют больнее.',
    'Код **HEARTINHAND**: 25 000 душ и 260 монет, один раз.',
  ] } },
  { v: '0.63.1', name: 'They Beat', lines: [
    '**She Never Looks Away:** its own hitmarker, six wings and an eye. In the Cursed Flight the wings beat for real and tire at the end. The dead leave rose feathers.',
  ], ru: { name: 'Они машут', lines: [
    '**She Never Looks Away:** свой хитмаркер, шесть крыльев и глаз. В проклятом полёте крылья машут по-настоящему и устают к концу. Убитые оставляют розовые перья.',
  ] } },
  { v: '0.63.0', name: 'Six Wings', lines: [
    '**VICTORIA, new E: Cursed Flight.** For 25-45% of your health the eye carries you 4 seconds. Shoot all you like, nothing heals. Then it drops you, hard.',
    '**She Never Looks Away, remade.** A mad eye with six wings hangs inside the gun and carries it. New draw, reload and inspect.',
  ], ru: { name: 'Шесть крыльев', lines: [
    '**VICTORIA, новая E: проклятый полёт.** За 25-45% здоровья глаз несёт тебя 4 секунды. Стрелять можно, лечения нет. Потом роняет, и больно всем внизу.',
    '**She Never Looks Away переделан.** Безумный глаз с шестью крыльями висит внутри пушки и несёт её. Новые доставание, перезарядка и осмотр.',
  ] } },
  { v: '0.62.0', name: 'The Night in Hand', lines: [
    '**Hands of the Unburied, remade.** One pair is a night sky with a moon in it, the other is a broken window, and something looks out.',
    '**VICTORIA:** the hunger of the Cursed Eye now waits 15 seconds, at 80 and at 100 (it was 10 and 5).',
  ], ru: { name: 'Ночь в руке', lines: [
    '**Руки к скинам The Unburied переделаны.** Одна пара теперь ночное небо с луной, вторая разбита, как окно, и оттуда кто-то смотрит.',
    '**VICTORIA:** голод Проклятого глаза теперь ждёт 15 секунд и на 80, и на 100 (было 10 и 5).',
  ] } },
  { v: '0.61.0', name: 'Potato, Fine Guns', lines: [
    '**Settings → Graphics:** the map and the monsters now have a resolution of their own, from 25%. Guns, hands and effects stay sharp.',
    'New preset **Potato, Fine Guns** for weak machines. Textures of the map, the monsters and the guns are set apart.',
  ], ru: { name: 'Картошка с хорошими пушками', lines: [
    '**Settings → Graphics:** у карты и монстров теперь своё разрешение, от 25%. Оружие, руки и эффекты остаются чёткими.',
    'Новый пресет **Potato, Fine Guns** для слабых машин. Текстуры карты, монстров и оружия настраиваются отдельно.',
  ] } },
  { v: '0.60.2', name: 'By the Neck', lines: [
    '**SAYONARA, After You:** at the farewell the blade now falls on the neck of the condemned, not on his barrel.',
    'A new inspect: nobody is executed. The headsman pulls him close by the rope and shows him to you. The writing is less than half the size and off the centre.',
  ], ru: { name: 'За шею', lines: [
    '**SAYONARA, After You:** на прощании нож падает приговорённому на шею, а не на ствол.',
    'Новый осмотр, уже без казни: палач подтягивает его за верёвку и показывает тебе. Надпись больше чем вдвое меньше и не в центре.',
  ] } },
  { v: '0.60.1', name: 'He Comes When Called', lines: [
    '**SAYONARA, After You:** the headsman now comes at the wave (R1/E) too, and at a farewell of 8 petals instead of 18, on any graphics preset.',
  ], ru: { name: 'Он приходит на зов', lines: [
    '**SAYONARA, After You:** палач теперь выходит и на волну (R1/E), а на прощание хватает 8 лепестков вместо 18. На любых настройках графики.',
  ] } },
  { v: '0.60.0', name: 'After You', lines: [
    '**SAYONARA, After You:** a new body. One gun is the headsman, the other the condemned. Petals raise the blade. After every farewell they trade places.',
    '**The farewell is an execution.** The blade comes down on the marked, and with enough petals the headsman himself stands behind them.',
    '**Hands are chosen in the Arsenal now,** third tab. In Trials you can try on any pair, even one you do not own.',
    '**The hall is kinder:** a Condemned skin or pair of hands is 5 in 100, a coffin 12 coins, the butcher 80. Doubles pay back less.',
    '**Guns are cheaper:** cases from 600 souls, and a gun of your choice costs a quarter less.',
    '**Mended:** forearms no longer leave the wrists when paired guns are drawn, and special crosshairs play on every hit.',
  ], ru: { name: 'После тебя', lines: [
    '**SAYONARA, After You:** новое тело. Один пистолет палач, второй приговорённый. Лепестки поднимают нож. После каждого прощания они меняются местами.',
    '**Прощание стало казнью.** Нож падает на помеченных, а если лепестков хватает, за ними встаёт сам палач.',
    '**Руки теперь выбираются в арсенале,** третья вкладка. В Trials можно примерить любую пару, даже чужую.',
    '**Зал подобрел:** скин или руки смертника выпадают с шансом 5%, гроб стоит 12 монет, мясник 80. За повторы возвращают меньше.',
    '**Оружие дешевле:** кейсы от 600 душ, а ствол на выбор стоит на четверть меньше.',
    '**Починено:** предплечья больше не отрываются от кистей, когда достаёшь парное оружие, а особые прицелы играют на каждом попадании.',
  ] } },
  { v: '0.59.0', name: 'The Last Invitation', lines: [
    '**SAYONARA lives.** The lilies breathe, open with the petals and hide something inside. Look closely, if you dare.',
    '**The Last Invitation (R1/E).** While you carry SAYONARA, even with the blade in hand, the wave adds two petals to up to eight already marked foes. Its damage, healing and cards remain.',
    '**The drums remember.** Fifteen petals per foe, independent of magazine capacity. New reload motion and restored grips when interrupted.',
    '**The sword keeps its arts.** The dash stays untouched. Jump Scares can be turned off in Settings.',
    '**Update compensation:** redeem INVITATION260 in Profile for 260 boss coins, once per profile.',
  ], ru: { name: 'Последнее приглашение', lines: [
    '**SAYONARA ожила.** Лилии дышат, раскрываются от лепестков и прячут что-то внутри. Присмотрись, если осмелишься.',
    '**Последнее приглашение (R1/E).** Пока SAYONARA с собой, даже с мечом в руках, волна добавляет по два лепестка до восьми уже помеченных врагов. Урон, лечение и карты сохранены.',
    '**Барабаны помнят.** До 15 лепестков на цель независимо от магазина. Новая перезарядка и восстановление хвата при отмене.',
    '**Меч сохраняет свои навыки.** Дэш не изменён. Скримеры отключаются в Settings.',
    '**Компенсация:** введи INVITATION260 в Profile и получи 260 монет босса один раз.',
  ] } },
  { v: '0.58.0', name: 'A Standing Ovation', lines: [
    '**A new box: the Butcher\'s Table.** 15 pairs of hands, 200 coins a pull, a Condemned pair within 40. They stay on with any weapon.',
    '**VICTORIA is cursed.** Kills in a row wake her eye: up to +220% damage, but it takes your interface, your blood, and at 80 your choice. A reload never breaks the row.',
    '**SAYONARA:** a miss costs no petals, a round goes through two, and the goodbye bursts on everyone near.',
    '**Vampirism is 40% weaker everywhere:** cards, blades, the wave. A few cards no longer outheal a crowd.',
    '**VICTORIA, A Standing Ovation:** a grand piano with a box at the back. She dances while you feed her, and somebody in the pit applauds.',
    '**Reloading has weight now:** the gun gives to the pull, and the hand moves in curves. Walking, jumping and turning are smoother too.',
  ], ru: { name: 'Овации стоя', lines: [
    '**Новый ящик: стол мясника.** 15 пар рук, 200 монет за прокрут, пара смертника не позже 40-го. Видны с любым оружием.',
    '**VICTORIA проклята.** Серия убийств будит её глаз: до +220% урона, но он забирает интерфейс, кровь, а с 80 и право сменить оружие. Перезарядка серию не сбивает.',
    '**SAYONARA:** промах не срывает лепестки, пуля прошивает двоих, а прощание взрывом достаёт всех рядом.',
    '**Вампиризм слабее на 40% везде:** карты, клинки, волна. Пара карт больше не перелечивает толпу.',
    '**VICTORIA, A Standing Ovation:** рояль с театральной ложей. Прима танцует, пока ты её кормишь, а из ямы кто-то аплодирует.',
    '**У перезарядки появился вес:** оружие поддаётся рывку, рука ходит по дуге. Шаг, прыжок и поворот тоже стали плавнее.',
  ] } },
  { v: '0.57.0', name: 'It Is Writing to You', lines: [
    '**They Are Closer writes now.** Every cut leaves a brush stroke hanging in the air, and the stroke is a hole with a dying sky in it.',
    '**The third hit closes the sign.** The strokes pull together, open at once, and one enormous face looks at you through all of them.',
    '**The world gives way.** Around a cut the walls gather in folds, like cloth that somebody is pulling from the other side.',
    '**Six new faces.** Look at them closely. Or rather do not.',
    '**The iron box** no longer hangs when it gives a weapon of the fifth tier.',
  ], ru: { name: 'Оно тебе пишет', lines: [
    '**They Are Closer теперь пишет.** Каждый удар оставляет в воздухе мазок кисти, и этот мазок: дыра, а в ней умирающее небо.',
    '**Третий удар дописывает знак.** Мазки стягиваются, раскрываются разом, и сквозь все сразу смотрит одно огромное лицо.',
    '**Мир поддаётся.** Вокруг разреза стены идут складками, как ткань, которую тянут с той стороны.',
    '**Шесть новых лиц.** Присмотрись к ним. Хотя лучше не надо.',
    '**Железный ящик** больше не зависает, когда выдаёт оружие 5 тира.',
  ] } },
  { v: '0.56.0', name: 'See You in Hell', lines: [
    '**SAYONARA says goodbye differently. No more head shots.** A round only scratches, but plants a petal in whoever it hits, up to 15.',
    '**Reloading tears every petal out of everyone at once:** up to ×18. Press reload again on the beat for 25% more. Do not overfeed one body: the flower sheds.',
    '**See You in the Next One** grew instead of being made: a lily that opens with your petals, a mask for a hammer, a thread of blood between the two.',
    '**She Never Left the Water:** black ice, and a drowned woman who swims from one pistol to the other. Her fingers are already outside.',
    '**VICTORIA, She Never Looks Away:** a violet eye at your very cheek and four wings that open with the streak. They reload her themselves.',
    '**The names are cut into the weapons now.** Look at either of them (the inspect button), and somebody will write to you.',
  ], ru: { name: 'Увидимся в аду', lines: [
    '**SAYONARA прощается иначе. Голова больше не нужна.** Пуля только царапает, но сажает в цель лепесток, до 15.',
    '**Перезарядка вырывает все лепестки изо всех разом:** до ×18. Второе нажатие в ритм: ещё +25%. Не перекармливай одного: цветок осыпается.',
    '**See You in the Next One** не сделан, а вырос: лилия раскрывается от лепестков, маска вместо курка, между пистолетами нить крови.',
    '**She Never Left the Water:** чёрный лёд и утопленница, которая плавает из одного пистолета в другой. Пальцы уже снаружи.',
    '**VICTORIA, She Never Looks Away:** фиолетовый глаз у самой щеки и четыре крыла, они раскрываются с серией. Перезаряжают её тоже они.',
    '**Имена теперь вырезаны в самом оружии.** Осмотри любое из них (кнопка осмотра), и кто-то тебе напишет.',
  ] } },
  { v: '0.55.1', name: 'Never Alone', lines: [
    '**They Are Closer: he is always with you now.** In the sword from the first second; and when it flies off, it leaves the door ajar by your hand.',
    '**With the other weapon out he does not leave.** Somebody stands at the edge of your sight. Look at him, and there is nobody. The next time he is nearer.',
    '**In the Procession the face behind the sky** keeps turning into another.',
    '**Its cuts open on a starry sky,** and the world bends at the brink. The panes of the broken sky show pieces of the real place.',
    '**A finger knocks from inside.** There is no rhythm to get used to.',
  ], ru: { name: 'Ты не один', lines: [
    '**They Are Closer: он теперь всегда рядом.** В мече с первой секунды, а когда меч улетает, у руки остаётся приоткрытая щель.',
    '**Со вторым оружием он не уходит.** Кто-то стоит на краю зрения. Посмотришь прямо, и никого нет. В следующий раз он ближе.',
    '**В Процессии лицо за небом** всё время перетекает в другое.',
    '**Удары открывают звёздное небо,** и мир на краю разлома гнётся. В осколках неба видны куски настоящего места.',
    '**Изнутри стучит палец.** К ритму не привыкнуть.',
  ] } },
  { v: '0.55.0', name: 'They Are Closer', lines: [
    '**The second Condemned of The Unburied.** Not a blade but a break in the world, and a sky behind it. It lies in every coffin.',
    '**Somebody is in there.** The more you kill in a row, the nearer he comes. He watches you, not the foe.',
    '**Where it cuts, the air stays broken** and is pressed shut by jerks. He is holding it from the other side.',
    '**The Procession breaks the sky,** and it only just closes.',
    '**On a long streak** small cracks open beside you. Something in them is looking for you.',
    '**Look the sword over, and do not look away.**',
  ], ru: { name: 'Они ближе', lines: [
    '**Второй смертник The Unburied.** Не клинок, а пролом в мире, и за ним чужое небо. Лежит во всех гробах.',
    '**Там кто-то есть.** Чем длиннее серия убийств, тем он ближе. Смотрит он на тебя, а не на врага.',
    '**Где меч прошёл, воздух остаётся разбитым** и закрывается рывками: с той стороны держат.',
    '**Процессия ломает небо,** и закрыться оно едва успевает.',
    '**На длинной серии** рядом с тобой открываются трещины. Из них тебя ищут.',
    '**Осмотри меч и не отводи глаз.**',
  ] } },
  { v: '0.54.1', name: 'True Size', lines: [
    '**The Unburied no longer grows as it flies.** It is as long at the foe as it is at your hand, so you see it leave, strike and come back. True for every skin.',
    '**The Moon They Never Buried** now tears a strip of night sky open behind it, and the stars stay hanging where it passed.',
    '**A cleaner wake:** it no longer folds over itself where the sword turns.',
  ], ru: { name: 'Настоящий размер', lines: [
    '**The Unburied больше не растёт в полёте.** У врага он той же длины, что у руки, и видно, как он улетает, бьёт и возвращается. Для всех скинов.',
    '**Луна, которую не похоронили** теперь рвёт за собой полосу ночного неба, и звёзды висят там, где она пролетела.',
    '**Шлейф чище:** больше не ломается складкой там, где меч разворачивается.',
  ] } },
  { v: '0.54.0', name: 'The Moon They Never Buried', lines: [
    '**The first Condemned of The Unburied.** Seven long splinters of black glass on a thread of moonlight, and a dead hand closed around an eclipse.',
    '**It lies in every coffin**, whichever place you open.',
    '**It fights its own way:** strokes that close into circles, its own gestures, inspect, wake and hitmarker.',
    '**The Procession becomes the phases of the moon**, and an eclipse hangs over it.',
    '**A lotus floats above the index finger.** Grey at first, turquoise on a long streak. It stays when you draw the other weapon.',
    '**Damage, speed and reach are those of the plain sword.**',
  ], ru: { name: 'Луна, которую не похоронили', lines: [
    '**Первый смертник The Unburied.** Семь длинных осколков чёрного стекла на лунной нити и мёртвая кисть, сжавшая затмение.',
    '**Лежит в каждом гробу**, какую бы карту ты ни открывал.',
    '**Дерётся по-своему:** удары замыкаются в круги, свои жесты, осмотр, шлейф и хитмаркер.',
    '**Процессия превращается в фазы луны**, а над ней висит затмение.',
    '**Над указательным пальцем парит лотос.** Сначала серый, на длинной серии бирюзовый. Со вторым стволом в руках не исчезает.',
    '**Урон, скорость и дальность как у обычного меча.**',
  ] } },
  { v: '0.53.1', name: 'Both Hands', lines: [
    '**The Unburied at a distance:** it no longer shrinks into a dot over the foe. It comes in from the side, goes through him, turns and goes through again.',
    '**The thrust is gone** from its third strikes, and after a cut the sword comes home at once.',
    '**At rest it hangs close and large**, sways, and now and then turns once about itself.',
    '**New gestures:** the hand draws one flowing line, the wrist leads and the fingers ripple after it.',
    '**Both hands mean something now:** wrists crossed and the sky opened, a ball of air rolled between the palms, a sign written on the open hand.',
  ], ru: { name: 'Обеими руками', lines: [
    '**The Unburied на дистанции:** меч больше не сжимается в точку над врагом. Он заходит сбоку, проходит насквозь, разворачивается и проходит ещё раз.',
    '**Тычок убран** из третьих ударов, а после взмаха меч сразу летит домой.',
    '**В покое висит близко и крупно**, покачивается и иногда лениво проворачивается.',
    '**Новые жесты:** рука ведёт одну плавную линию, кисть впереди, пальцы идут волной следом.',
    '**Две руки теперь со смыслом:** скрещённые запястья раскрывают небо, ладони катают шар воздуха, пальцы пишут знак на открытой ладони.',
  ] } },
  { v: '0.53.0', name: 'Bare Hands', lines: [
    '**Touch controls.** On a phone without a controller the buttons come by themselves: left thumb walks, right thumb looks. Hold ATTACK and drag to aim while you strike.',
    '**One button reloads and uses:** it turns into a hand when there is something to take.',
    '**Tap the other weapon** to switch, tap the one you hold to look at it.',
    '**Settings → Touch Buttons:** drag every button where you want it, change its size and the opacity.',
    'A connected controller still takes over at the first press. The inventory has a close button.',
  ], ru: { name: 'Голыми руками', lines: [
    '**Сенсорное управление.** На телефоне без геймпада кнопки появляются сами: левый палец ходит, правый смотрит. Зажми атаку и веди пальцем, чтобы бить и целиться сразу.',
    '**Одна кнопка на перезарядку и действие:** рядом с чем-то полезным превращается в руку.',
    '**Тап по другому оружию** меняет его, тап по тому, что в руках, запускает осмотр.',
    '**Settings → Touch Buttons:** любую кнопку можно перетащить, изменить размер и прозрачность.',
    'Геймпад по-прежнему перехватывает управление с первого нажатия. В инвентаре есть кнопка закрытия.',
  ] } },
  { v: '0.52.1', name: 'Off the Leash', lines: [
    '**The Unburied flies far more.** It reaches 12 m from the start, 18 with the feud, and goes all the way there. With nobody around it flies out where you look.',
    '**Overhead strikes start high up.** It climbs over the target, hangs, and falls with everything it has. The floor breaks.',
    '**At rest it hangs point down** and is no longer fastened to you: late after a jump, late after a turn. Six ways to come home.',
    '**It can be looked at:** the inspect button, both hands.',
    '**The hands are graceful now:** the wrist leads, the fingers follow one by one. New nails: long, thin, black and sharp.',
    'The short pecks are gone, and so are the three strokes under the crosshair.',
  ], ru: { name: 'Сорвался с поводка', lines: [
    '**The Unburied летает намного чаще.** Достаёт на 12 м сразу (18 с серией) и сам долетает до любого, кто дальше вытянутой руки. Никого нет: улетает туда, куда смотришь.',
    '**Удары сверху начинаются высоко.** Меч взлетает над целью, зависает и падает всем весом. Пол трескается.',
    '**В покое висит лезвием вниз** и больше не приклеен: отстаёт в прыжке и на повороте. Шесть разных возвратов.',
    '**Появился осмотр:** обычная кнопка осмотра, обе руки.',
    '**Руки стали изящнее:** кисть ведёт, пальцы догоняют волной. Новые ногти: длинные, тонкие, чёрные, острые.',
    'Короткие тычки убраны, три полоски под прицелом тоже.',
  ] } },
  { v: '0.52.0', name: 'The Serpent', lines: [
    '**The Unburied sees whom you look at.** It flies to him wherever he stands, aside or in the air, follows if he walks, goes through the crowd and whirls home beside your hand.',
    '**L2 / G is its own skill now: The Serpent.** One long way through five of them (up to nine with the feud) and back, every 9 s. Your relic sleeps meanwhile.',
    '**The Procession is as wide as your view.** The copies go out like a fan and come down from the sides and from above. Both hands call them.',
    '**Eight gestures of the hand,** and hands and fingers that gather speed and lose it instead of jumping.',
    '**The sword is weaker at first:** 86 damage instead of 134, drinks 1.6 instead of 2, but every ten kills sharpen it by 7%.',
    '**Its three plain coats are new:** live coal, old bone, black glass. No more print over the blade.',
  ], ru: { name: 'Змейка', lines: [
    '**The Unburied видит, на кого ты смотришь.** Летит к нему вбок и вверх, догоняет, проходит сквозь толпу и прокручивается у руки на возврате.',
    '**На L2 / G теперь навык меча, «Змейка».** Один длинный путь сквозь пятерых (до девяти с серией) и домой, раз в 9 с. Реликвия на это время спит.',
    '**«Процессия» во весь экран.** Копии расходятся веером и падают с боков и сверху. Зовут их обе руки.',
    '**Восемь жестов,** а кисти и пальцы теперь разгоняются и тормозят, а не прыгают.',
    '**На старте меч слабее:** 86 урона вместо 134, лечит 1,6 вместо 2, зато каждые 10 убийств точат его на 7%.',
    '**Три простых скина меча сделаны заново:** живой уголь, старая кость, чёрное стекло. Без узора поверх клинка.',
  ] } },
  { v: '0.51.0', name: 'The Long Arm', lines: [
    '**The Unburied leaves the hand for real.** Thicker, wider, it flies out to the one you look at, grows on the way and cuts across the whole view. Eight strikes, four finishers.',
    '**The Procession takes the place of Sandevistan:** L1 + R1 / Q. The sword comes to hand by itself, cuts an arc, copies step out along it and hunt the nearest. L2 / G is your relic again.',
    '**No more swords hanging about** with ordinary strikes. They come only when called.',
    '**The feud goes to 100:** the longer it is the further the sword flies (6.5 to 16 m) and the more copies answer (9, 13, 17).',
    '**Loading no longer hangs** when the network drops for a moment. Pictures in the Arsenal are back in their places.',
    '**The black hands are everyone\'s now.** Monsters no longer flash white when hit.',
  ], ru: { name: 'Длинная рука', lines: [
    '**The Unburied теперь правда улетает от руки.** Он толще и шире, летит к тому, на кого смотришь, растёт в полёте и рубит через весь экран. Восемь ударов и четыре добивающих.',
    '**«Процессия» теперь вместо сандевистана:** L1 + R1 / Q. Меч сам прыгает в руку, чертит дугу, по ней выходят копии и бьют ближайших. На L2 / G снова реликвия.',
    '**Лишние мечи рядом с твоим больше не висят.** Копии приходят только по навыку.',
    '**Серия до 100:** чем она длиннее, тем дальше летит меч (от 6,5 до 16 м) и тем больше копий (9, 13, 17).',
    '**Загрузка больше не зависает,** если сеть пропала на секунду. Картинки в арсенале вернулись на свои места.',
    '**Чёрные руки теперь у всех.** Мобы больше не вспыхивают белым от ударов.',
  ] } },
  { v: '0.50.0', name: 'The Procession', lines: [
    '**The Unburied no longer flies alone.** Every tenth step of its tally brings one more black blade behind it, up to three.',
    '**L2 / G is its own art now: The Procession.** Nine swords fall along your line for 800%, every 20 s, also with the gun in hand. Your relic sleeps while you carry the blade.',
    '**Third strike:** a fan of swords down the line. **Dash strike:** a wheel of blades round you. **Plunge:** the blade dives with you and the graves answer around the place.',
    '**In co-op you see your partner\'s sword fly,** cut and call the others. It used to hang still beside the hand.',
    'The blade now goes round the hand when one order interrupts another. The strikes themselves hit as before.',
  ], ru: { name: 'Процессия', lines: [
    '**The Unburied больше не летает один.** Каждые 10 ступеней счёта за ним встаёт ещё один чёрный клинок, всего до трёх.',
    '**На L2 / G теперь навык меча, «Процессия».** Девять мечей падают по линии взгляда, 800% урона раз в 20 с, работает и со стволом в руках. Реликвия спит, пока меч с тобой.',
    '**Третий удар:** веер мечей по линии. **С рывка:** кольцо клинков вокруг тебя. **В падении:** меч ныряет вместе с тобой, а вокруг встают могилы.',
    '**В коопе видно, как летает меч напарника,** рубит и зовёт остальных. Раньше он просто висел у руки.',
    'Клинок обходит руку, если один приказ перебил другой. Урон обычных ударов прежний.',
  ] } },
  { v: '0.49.0', name: 'The Unburied', lines: [
    '**A sword nobody holds.** The Unburied, tier V: two dead fingers give the order, the blade flies and obeys.',
    '**Dull at first, sharpened by its kills:** every 10 kills with it add 6% damage for the whole vigil, up to 40 times.',
    '**The feud:** kills in a row add 1% each, up to 30. Rest too long and it bleeds away.',
    '**At the Bell the feud is sworn against the boss:** it stops fading and adds 2% damage to him for each kill in it.',
    'It drinks twice as deep as other blades and cuts from 6.5 m away. Find it in the weapon case, or try it in Trials.',
  ], ru: { name: 'Непогребённый', lines: [
    '**Меч, который никто не держит.** The Unburied, 5 тир: два мёртвых пальца отдают приказ, клинок летит и слушается.',
    '**Сначала тупой, точится об убитых:** каждые 10 убийств им дают +6% урона на весь забег, до 40 раз.',
    '**Вражда:** убийства подряд дают по +1%, до 30. Долго отдыхаешь, и она вытекает.',
    '**У колокола вражда становится клятвой против босса:** больше не тает и даёт +2% урона по нему за каждое убийство в серии.',
    'Пьёт кровь вдвое жаднее других клинков и достаёт с 6,5 м. Ищи в оружейном кейсе или возьми на пробу в Trials.',
  ] } },
  { v: '0.48.0', name: 'Flesh and Bone', lines: [
    '**The hunter has hands.** The gloves are off: skin, nails, old scars, and blood that no longer washes out.',
    '**Every grip was set again** for the new hands, on all 39 weapons. Fingers close round the handle, the finger lies on the trigger.',
    '**Joints keep their shape** when they bend, and the wrist no longer breaks at the top of a heavy swing.',
    'The coat sleeve now fits the arm.',
  ], ru: { name: 'Плоть и кость', lines: [
    '**У охотника появились руки.** Перчаток больше нет: кожа, ногти, старые шрамы и кровь, которая уже не отмоется.',
    '**Хват пересобран на всех 39 стволах и клинках.** Пальцы обхватывают рукоять, указательный лежит на спуске.',
    '**Суставы не сплющиваются** на сгибе, а кисть больше не ломается на пике тяжёлого удара.',
    'Рукав плаща теперь сидит по руке.',
  ] } },
  { v: '0.47.0', name: 'Empty Hands', lines: [
    '**Reloading is back.** Every gun loads in its own way. R, or □ on the pad; an empty gun loads itself. Swap weapons with X, the wheel, 1 and 2, or △.',
    '**A magazine no longer ramps up damage.** The ramp cards are gone. In their place: bigger magazines, faster hands, a gun that loads itself while your blade is out.',
    '**VICTORIA and SAYONARA are tier 5**: rarer, dearer, and the strongest in hands that aim.',
    '**Two new Condemned skins**: A Standing Ovation and She Never Left the Water.',
    '**The finisher is marked.** Three claws under the crosshair: when the third turns red, the next strike is the heavy one.',
    'Bell Breaker is held in one hand, like the heavy revolver it is.',
  ], ru: { name: 'Пустые руки', lines: [
    '**Перезарядка вернулась.** У каждого ствола своя. R или □ на геймпаде, пустой заряжается сам. Смена оружия: X, колесо, 1 и 2 или △.',
    '**Урон от обоймы больше не растёт.** Карт на разгон нет, вместо них: магазин больше, руки быстрее, ствол заряжается сам, пока в руке клинок.',
    '**VICTORIA и SAYONARA теперь 5 тир**: реже, дороже и сильнее всех, если попадать.',
    '**Два новых скина Смертника**: A Standing Ovation и She Never Left the Water.',
    '**Финишер видно.** Три когтя под прицелом: третий покраснел, значит следующий удар добивающий.',
    'Bell Breaker держится одной рукой, как и положено тяжёлому револьверу.',
  ] } },
  { v: '0.46.0', name: 'Read the Bargain', lines: [
    '**Modifiers have new pictures**, in the hand of the boss portraits. You can tell what each one is about.',
    '**Point at a modifier to read it.** Gold is what it gives, red is what it takes. Nothing is taken until you press.',
    'The modifiers of a running vigil can be read again in the pause menu.',
  ], ru: { name: 'Читай, на что подписался', lines: [
    '**У модификаторов новые картинки** в стиле портретов боссов: видно, про что каждый.',
    '**Наведи на модификатор и прочти.** Золотым написано, что даёт, красным, что забирает. Пока не нажмёшь, он не включится.',
    'Модификаторы текущего забега можно перечитать в паузе.',
  ] } },
  { v: '0.45.1', name: 'One Press, One Round', lines: [
    '**Guns no longer spit a handful of rounds at once.** A gun that had been silent for a while paid back every shot it had missed in a single instant. Now one press is one round.',
    'Victoria’s streak and SAYONARA’s petals count honestly again: no magazine burnt by one click.',
  ], ru: { name: 'Один клик, одна пуля', lines: [
    '**Стволы больше не выплёвывают горсть пуль за раз.** Помолчавшее оружие отдавало все невыпущенные выстрелы в один миг. Теперь один клик это одна пуля.',
    'Серия Victoria и лепестки SAYONARA снова считаются честно: один клик не сжигает обойму.',
  ] } },
  { v: '0.45.0', name: 'The Price of Mercy', lines: [
    '**Souls and coins now depend on the difficulty.** Vigil pays less, Requiem pays as before, and it only gets richer from there: Open Grave gives ×2.5 souls and ×3 coins.',
    'The multipliers stand beside every difficulty, in the co-op lobby too.',
    '**This page.** After every update it tells you once what is new. To read it again: What’s New in the main menu.',
  ], ru: { name: 'Цена милосердия', lines: [
    '**Души и монеты зависят от сложности.** Vigil платит меньше, Requiem как раньше, дальше всё щедрее: Open Grave даёт ×2.5 душ и ×3 монет.',
    'Множители подписаны прямо в выборе сложности и в лобби на двоих.',
    '**Это окно.** После каждого обновления оно один раз расскажет, что нового. Перечитать: What’s New в главном меню.',
  ] } },
  { v: '0.44.0', name: 'Who Is Calling', lines: [
    '**Friends.** Play Together → Enter a Code: type a friend’s code once. From then on you see who is in the game and call them with one press.',
    'A call also reaches a vigil played alone: answer from the pause menu, the vigil is saved.',
    '**Portraits.** You can tell who calls by the coat: each one has its own ruined face.',
  ], ru: { name: 'Кто зовёт', lines: [
    '**Друзья.** Play Together → Enter a Code, один раз ввести код друга. Дальше видно, кто в сети, и можно позвать одной кнопкой.',
    'Вызов приходит и в одиночный забег: ответь из паузы, забег сохранится.',
    '**Портреты.** Кто зовёт, видно по плащу: у каждого своё жуткое лицо.',
  ] } },
  { v: '0.43.0', name: 'Every Blow Has a Face', lines: [
    '**Boss strikes are remade.** A wind-up, a follow-through, a heavy recovery, and a silhouette of its own for every move.',
    'Ten bosses each turn into their second phase in their own way.',
    'New walks: Bellwarden, Verdigris, Stag, Hunter, Ghoul and others no longer slide.',
  ], ru: { name: 'У каждого удара своё лицо', lines: [
    '**Удары боссов переделаны.** Замах, занос и тяжёлый возврат, у каждого приёма свой силуэт.',
    'Десять боссов по-своему превращаются во второй фазе.',
    'Новые походки: Bellwarden, Verdigris, Stag, Hunter, Ghoul и другие больше не скользят.',
  ] } },
];
const num = (v) => String(v).split('.').map(Number), older = (a, b) => { const x = num(a), y = num(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) < (y[i] || 0); return false; };
/** What to show on this visit; marks it as seen. known: this browser has played before (a newcomer has nothing to catch up on). */
export function unseenNews(storage, known, all = NEWS) {
  let was = null; try { was = storage.getItem(NEWS_KEY); if (was !== all[0].v) storage.setItem(NEWS_KEY, all[0].v); } catch { return []; }   // no storage: it would come back every time
  if (!was) return known ? all.slice(0, 1) : [];
  return all.filter((n) => older(was, n.v)).slice(0, 3);
}
