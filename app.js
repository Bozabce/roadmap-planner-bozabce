const SOURCE_SHEET = 'https://docs.google.com/spreadsheets/d/1klo5kKucuJC8RlijWsVlbZaFXJ1pbDvUi5zqJEeDfUA/edit?gid=756290216';
const SOURCE_CONFLUENCE = 'https://confluence.vk.team/pages/viewpage.action?pageId=1274743602';
const SOURCE_JIRA = 'https://jira.vk.team/secure/RapidBoard.jspa?rapidView=8286&projectKey=UCHITC';
const ROLES = ['back', 'front', 'qa'];
const ROLE_LABELS = { back: 'Back', front: 'Front', qa: 'QA' };
const DISPLAY_ROLES = ['front', 'back', 'qa'];
const ESTIMATE_OPTIONS = [0, 0.2, 0.5, 1, 1.5, 2, 2.5, 3, 4, 5];
const CONFLUENCE_META = {
  'Маркетплейс материалов в ПкУ': { pageId: '1816367538', abTestName: 'marketplace_for_content_restriction', description: '<h3>Контекст</h3><p>В сентябре запустили фичу «Ограничение контента в ПкУ». 44% трафика в ПкУ не выполняет условие доступа к контенту. При этом контент уже формирует 74% выручки за год.</p><h3>Вариант решения</h3><p>Добавляем оплату доступа к контенту для учителя, ученика и родителя прямо в сценарии ограничения.</p><h3>Гипотеза</h3><p>Если запустить оплату для учителей без доступа к контенту, а также для учеников и родителей, то увеличим выручку и сможем развивать новую модель монетизации.</p><h3>Описание для дизайнера</h3><p>Показываем понятную причину ограничения, стоимость доступа и следующий шаг для каждого типа пользователя.</p>' },
  'Грамоты за ДЗ 2.0': { pageId: '1924427404', abTestName: 'gramoty_za_dz_v2', description: '<h3>Контекст</h3><p>Первая версия «Грамот за ДЗ» дала рост ARPAU на 2,34%, выданных ДЗ на 4%, активных дней ученика на 1,5% и решённых карточек на 1,9%.</p><h3>Вариант решения</h3><p>Закрываем недочёты первой версии и усиливаем награду после выполнения домашнего задания.</p><h3>Гипотеза</h3><p>Если закрыть недочёты первой версии и усилить продукт, то ещё больше увеличим влияние на ДЗ и активные дни ученика.</p><h3>Описание для дизайнера</h3><p>Показываем грамоту как короткий понятный конграт после результата и не уводим учителя из сценария ДЗ.</p>' },
  'Доработка формы регистрации': { pageId: '1980187524', description: '<h3>Контекст</h3><p>В саппорт выросли заявки год к году из-за проблем в форме регистрации учителя.</p><h3>Вариант решения</h3><p>Упрощаем заполнение формы, подсказки и поиск школы, сохраняя обязательные поля.</p><h3>Гипотеза</h3><p>Если исправить проблемы формы регистрации, то сократятся заявки в саппорт.</p><h3>Описание для дизайнера</h3><p>Название школы видно полностью. Подсказки и поиск по школам соответствуют макетам. Изменения катим на всех без АБ.</p>' },
  'Редизайн ПкУ': { pageId: '1924427379', description: '<h3>Контекст</h3><p>Сервис ПкУ усложнился из-за новых типов материалов, подвидов, внеурочной активности, «Действий подряд» и ограничения контента.</p><h3>Вариант решения</h3><p>Пересобираем навигацию и группировку материалов вокруг основных действий учителя.</p><h3>Гипотеза</h3><p>Если упростить навигацию и структуру сервиса, то учитель быстрее найдёт нужный материал и чаще выдаст ДЗ.</p><h3>Описание для дизайнера</h3><p>Нужно сохранить привычный поиск и сделать структуру материалов более понятной.</p>' },
  'Яйца за решение ДЗ в первые 2 дня после выдачи': { pageId: '1924427399', description: '<h3>Контекст</h3><p>Мотивация ученика после выдачи ДЗ должна поддерживать решение задания в первые два дня.</p><h3>Вариант решения</h3><p>Начисляем яйца за раннее решение и показываем их связь с результатом класса.</p><h3>Гипотеза</h3><p>Если поддержать решение ДЗ в первые два дня наградой, то вырастет доля активных учеников.</p><h3>Описание для дизайнера</h3><p>Показываем понятный конграт и связь результата с активностью класса.</p>' },
  'Похвала учителя через инструмент ДЗ': { pageId: '1924427430', description: '<h3>Контекст</h3><p>Похвала учителя за ДЗ помогает связать результат ученика с конкретным действием учителя.</p><h3>Вариант решения</h3><p>Добавляем учителю быстрый сценарий похвалы после просмотра результата ученика.</p><h3>Гипотеза</h3><p>Если дать учителю простой способ похвалить ученика, то вырастет повторная выдача и решение ДЗ.</p><h3>Описание для дизайнера</h3><p>Показываем персональную похвалу после решения ДЗ и не перекрываем основной сценарий.</p>' },
  'Начать урок для НЕактивных': { pageId: '2162431827', description: '<h3>Контекст</h3><p>Неактивным учителям важно предложить понятный следующий шаг вместо пустого сценария «Начать урок».</p><h3>Вариант решения</h3><p>Показываем релевантный материал и действие для выдачи ДЗ прямо на стартовом экране.</p><h3>Гипотеза</h3><p>Если предложить учителю конкретный следующий шаг, то вырастет возвращаемость и выдача ДЗ.</p><h3>Описание для дизайнера</h3><p>Показываем действие, которое ведёт к выдаче ДЗ и не требует дополнительного поиска.</p>' },
  'Новые карточки 2-4 класс': { pageId: '1763146557', description: '<h3>Контекст</h3><p>Новые карточки расширяют контент для 2–4 классов и должны быть доступны в привычном флоу учителя.</p><h3>Вариант решения</h3><p>Добавляем новые карточки в каталог и выдачу без изменения базового сценария.</p><h3>Гипотеза</h3><p>Если расширить выбор материалов, то вырастут выдача ДЗ и регулярность работы учителя.</p><h3>Описание для дизайнера</h3><p>Сохраняем понятную структуру выбора материала и выдачи ДЗ.</p>' },
  'Движение в марафоне ученику и учителю': { pageId: '1924427514', description: '<h3>Контекст</h3><p>Учитель не отслеживает текущий статус класса в марафоне. Изменение позиции может мотивировать его сделать экстра-действие и выдать ДЗ.</p><h3>Вариант решения</h3><p>Показываем динамику места и яиц учителю, а ученику - таблицу соревнования.</p><h3>Гипотеза</h3><p>Если показывать рост места и яиц учителю и таблицу соревнования ученику, то вырастут активность учеников и выдача ДЗ.</p><h3>Описание для дизайнера</h3><p>Показываем только рост, не чаще раза в три дня и не больше трёх раз за марафон.</p>' },
  'Выдача готовой проверочной на главной': { pageId: '1924427418', description: '<h3>Контекст</h3><p>67% учителей чаще всего ищут тесты и проверочные работы. Учитель не видит готовую проверочную в момент, когда нужно проверить класс.</p><h3>Вариант решения</h3><p>Размещаем готовую проверочную на главной, в «Моих заданиях» и ПкУ ближе к нужной дате.</p><h3>Гипотеза</h3><p>Если предложить готовую проверочную за две недели до школьной работы в главной, «Моих заданиях» и ПкУ, то вырастут выдача ДЗ и число выдающих учителей.</p><h3>Описание для дизайнера</h3><p>На главной показываем блок с видом работы и датой «до», в «Моих заданиях» - баннер и предвыбор работы.</p>' },
  'ДЗ по автодомашкам на стороне ученика': { pageId: '1781432002', description: '<h3>Контекст</h3><p>Проверочные, квизы и домашние задания из автодомашек требуют понятного сценария на стороне ученика и корректной работы пейвола.</p><h3>Вариант решения</h3><p>Убираем лишний проверочный экран и делаем списание бусин понятным в едином сценарии задания.</p><h3>Гипотеза</h3><p>Если убрать лишний проверочный экран и сделать списание бусин понятным, то вырастет ARPU ученика.</p><h3>Описание для дизайнера</h3><p>Делаем дизайн таким же, как у заданий из карточек.</p>' },
  'Двух- и более кратность в марафоне': { pageId: '2162432418', description: '<h3>Контекст</h3><p>Марафоны проходят каждый месяц, и после нескольких марафонов активность начинает сливаться.</p><h3>Вариант решения</h3><p>Показываем предыдущие заслуги классов и учеников рядом с текущим результатом.</p><h3>Гипотеза</h3><p>Если показать предыдущие заслуги классов и учеников, то увеличатся активность учеников и выдача ДЗ.</p><h3>Описание для дизайнера</h3><p>В рейтинге показываем количество победителей и призёров на разных уровнях.</p>' },
  'AI-помощник': { pageId: '1843186540' },
  'Всероссийские лиги марафонов': { pageId: '2056264686' },
  'Новый дизайн плеера автодомашек': { pageId: '2019122743' },
  'Промо MAX в профиле': { pageId: '2112536877' },
  '[SEO] Микроразметка текстов': { pageId: '2123637432' },
  'Промо MAX в олимпиадах': { pageId: '2134305920', abTestName: 'chat_bot_max_hw_v2' },
  'Исправление фокуса на ДЗ': { pageId: '2118438094' },
  'ЦОК': { pageId: '1274744024' },
};
const confluenceUrl = (pageId) => `https://confluence.vk.team/pages/viewpage.action?pageId=${pageId}`;
const MANUAL_SYNC_OVERRIDES = {};
const SPRINTS = [
  { id: 's-2', date: '16–29 ноября 2026', capacity: { back: 2, front: 2, qa: 1.5 } },
  { id: 's-1', date: '30 ноября – 13 декабря 2026', capacity: { back: 2, front: 2, qa: 1.5 } },
  { id: 's0', date: '14–27 декабря 2026', capacity: { back: 2, front: 2, qa: 1.5 } },
  { id: 's1', date: '12–25 января 2027', capacity: { back: 2, front: 2, qa: 1.5 } },
  { id: 's2', date: '26 января – 8 февраля 2027', capacity: { back: 2, front: 2, qa: 1.5 } },
  { id: 's3', date: '9–22 февраля 2027', capacity: { back: 2, front: 2, qa: 1.5 } },
  { id: 's4', date: '23 февраля – 8 марта 2027', capacity: { back: 2, front: 2, qa: 1.5 } },
  { id: 's5', date: '9–22 марта 2027', capacity: { back: 2, front: 2, qa: 1.5 } },
  { id: 's6', date: '23 марта – 5 апреля 2027', capacity: { back: 2, front: 2, qa: 1.5 } },
  { id: 's7', date: '6–19 апреля 2027', capacity: { back: 2, front: 2, qa: 1.5 } },
  { id: 's8', date: '20 апреля – 3 мая 2027', capacity: { back: 2, front: 2, qa: 1.5 } },
  { id: 's9', date: '4–17 мая 2027', capacity: { back: 2, front: 2, qa: 1.5 } },
  { id: 's10', date: '18–31 мая 2027', capacity: { back: 2, front: 2, qa: 1.5 } },
  { id: 's11', date: '1–14 июня 2027', capacity: { back: 2, front: 2, qa: 1.5 } },
  { id: 's12', date: '15–28 июня 2027', capacity: { back: 2, front: 2, qa: 1.5 } },
  { id: 's13', date: '29 июня – 12 июля 2027', capacity: { back: 2, front: 2, qa: 1.5 } },
  { id: 's14', date: '13–26 июля 2027', capacity: { back: 2, front: 2, qa: 1.5 } },
  { id: 's15', date: '27 июля – 9 августа 2027', capacity: { back: 2, front: 2, qa: 1.5 } },
  { id: 's16', date: '10–23 августа 2027', capacity: { back: 2, front: 2, qa: 1.5 } },
  { id: 's17', date: '24 августа – 6 сентября 2027', capacity: { back: 2, front: 2, qa: 1.5 } },
  { id: 's18', date: '7–20 сентября 2027', capacity: { back: 2, front: 2, qa: 1.5 } },
  { id: 's19', date: '21–30 сентября 2027', capacity: { back: 2, front: 2, qa: 1.5 } },
];
const SPRINT_DATE_RANGES = {
  's-2': ['2026-11-16', '2026-11-29'],
  's-1': ['2026-11-30', '2026-12-13'],
  s0: ['2026-12-14', '2026-12-27'],
  s1: ['2027-01-12', '2027-01-25'],
  s2: ['2027-01-26', '2027-02-08'],
  s3: ['2027-02-09', '2027-02-22'],
  s4: ['2027-02-23', '2027-03-08'],
  s5: ['2027-03-09', '2027-03-22'],
  s6: ['2027-03-23', '2027-04-05'],
  s7: ['2027-04-06', '2027-04-19'],
  s8: ['2027-04-20', '2027-05-03'],
  s9: ['2027-05-04', '2027-05-17'],
  s10: ['2027-05-18', '2027-05-31'],
  s11: ['2027-06-01', '2027-06-14'],
  s12: ['2027-06-15', '2027-06-28'],
  s13: ['2027-06-29', '2027-07-12'],
  s14: ['2027-07-13', '2027-07-26'],
  s15: ['2027-07-27', '2027-08-09'],
  s16: ['2027-08-10', '2027-08-23'],
  s17: ['2027-08-24', '2027-09-06'],
  s18: ['2027-09-07', '2027-09-20'],
  s19: ['2027-09-21', '2027-09-30'],
};
SPRINTS.forEach((sprint) => {
  const [startDate, endDate] = SPRINT_DATE_RANGES[sprint.id] || [];
  sprint.startDate = startDate;
  sprint.endDate = endDate;
});

const IMPORTED_SEEDS = [
  ['marketplace', 'high', 'ab', 'Маркетплейс материалов в ПкУ', 'done', '2027-01-23', [1.5, 1, .5], [1.5, 1, .5], [153, 74, 35], 'UCHITC-10333'],
  ['trainers', 'high', 'ab', 'Грамоты за ДЗ 2.0', 'done', '2027-01-23', [.5, .5, .2], [.5, .5, .5], [2, 15, 0], 'UCHITC-10331'],
  ['marketplace', 'low', 'all', 'Закрытие АБ-тестов', 'done', '2027-01-23', [.2, .2, .2], [.2, .3, .3], [0, 0, 0], 'UCHITC-10322'],
  ['marketplace', 'middle', 'all', 'Миграция', 'done', '2027-01-30', [.2, .2, .2], [.2, .2, .3], [0, 0, 0], 'UCHITC-10339'],
  ['marketplace', 'high', 'ab', 'Легкий старт / Ходоки GR', 'done', '2027-02-06', [.2, .2, .2], [.2, .2, .2], [0, 0, 0], 'UCHITC-10337'],
  ['marketplace', 'high', 'all', 'Добавление курсов и плеера автодомашек в app', 'done', '2027-02-20', [.5, .8, .5], [.5, .8, .5], [0, 0, 0], 'UCHITC-10306'],
  ['marketplace', 'middle', 'all', 'Доработка формы регистрации', 'done', '2027-02-20', [.2, .2, .5], [.2, .2, .5], [0, 0, 0], 'UCHITC-10319'],
  ['marketplace', 'middle', 'ab', 'Действия подряд 2.0 - Доработка', 'done', '2027-02-27', [1, .5, .3], [1, .5, .3], [0, 0, 0], 'UCHITC-10300'],
  ['marketplace', 'low', 'ab', 'Раскатка АБ-тестов - Маркетплейс', 'planned', '2027-03-06', [.2, .2, .2], [.2, .2, .2], [0, 0, 0], 'UCHITC-10356'],
  ['trainers', 'high', 'all', 'Исправление фокуса на ДЗ', 'done', '2027-03-13', [.2, .5, .2], [.2, .5, .2], [0, 0, 0], 'UCHITC-10349'],
  ['trainers', 'middle', 'ab', 'Промо MAX в VK', 'done', '2027-03-20', [.2, .2, .2], [.2, .2, .2], [0, 0, 0], 'UCHITC-10338'],
  ['marketplace', 'middle', 'all', 'ЦОК', 'done', '2027-03-27', [.5, .2, .3], [.5, .2, .5], [0, 0, 0], 'UCHITC-10332'],
  ['trainers', 'middle', 'ab', 'app / Смарт-баннеры под сегмент', 'done', '2027-04-03', [.2, .2, .2], [.2, .2, .2], [0, 0, 0], 'UCHITC-10307'],
  ['trainers', 'low', 'ab', 'Промо MAX в олимпиадах', 'done', '2027-04-10', [.2, .2, .2], [.2, .2, .2], [0, 0, 0], 'UCHITC-10309'],
  ['marketplace', 'middle', 'ab', 'Редизайн ПкУ', 'done', '2027-04-17', [1.5, 2, 1.5], [1.5, 2, 1.5], [0, 0, 0], 'UCHITC-10279'],
  ['trainers', 'middle', 'ab', 'app / Розыгрыш', 'done', '2027-04-24', [.2, .2, .2], [.2, .2, .2], [0, 0, 0], 'UCHITC-10308'],
  ['marketplace', 'low', 'all', '[SEO] Генерация мелкотекстов для AI', 'done', '2027-05-01', [.5, .5, .5], [.5, .5, .5], [0, 0, 0], 'UCHITC-10328'],
  ['trainers', 'high', 'ab', 'Отсылка к учителям 2.0. Результаты другого класса', 'planned', '2027-05-08', [.5, .5, .3], [.5, .5, .5], [0, 0, 0], 'UCHITC-10269'],
  ['marketplace', 'middle', 'ab', 'app / Попап для кросс-девайс перехода', 'planned', '2027-05-15', [.2, .3, .2], [.2, .3, .2], [0, 0, 0], 'UCHITC-10338'],
  ['marketplace', 'high', 'ab', 'Маркетплейс. Доработки', 'planned', '2027-05-22', [.5, .7, .7], [.5, .7, .7], [0, 0, 0], 'UCHITC-10339'],
  ['trainers', 'middle', 'ab', 'Промо MAX в профиле', 'idea', '2027-05-29', [.2, .2, .2], [.2, .2, .2], [0, 0, 0], 'UCHITC-10334'],
  ['marketplace', 'middle', 'all', '[SEO] Микроразметка текстов', 'estimated', '2027-06-05', [.5, .5, .5], [.5, .5, .5], [0, 0, 0], 'UCHITC-10333'],
  ['trainers', 'high', 'ab', 'Яйца за решение ДЗ в первые 2 дня после выдачи', 'estimated', '2027-06-12', [.7, .7, .7], [.7, .7, .7], [0, 0, 0], 'UCHITC-10330'],
  ['trainers', 'middle', 'ab', 'Похвала учителя через инструмент ДЗ', 'hold', '', [.2, .2, .2], [.2, .2, .2], [0, 0, 0], 'UCHITC-10330'],
  ['trainers', 'middle', 'all', 'Начать урок для НЕактивных', 'hold', '', [.2, .2, .2], [.2, .2, .2], [0, 0, 0], 'UCHITC-10329'],
  ['trainers', 'high', 'all', 'AI-помощник', 'done', '2027-01-30', [1, 1, .5], [1, 1, .5], [31, 62, 14], 'UCHITC-10331'],
  ['trainers', 'high', 'all', 'Вынос ДЗ из монолита', 'idea', '2027-03-06', [.5, .5, .5], [.5, .5, .5], [11, 0, 0], 'UCHITC-10321'],
  ['trainers', 'high', 'ab', 'ДЗ после миграции / реги', 'done', '2027-03-13', [1, 1, .5], [1, 1, .5], [0, 0, 0], 'UCHITC-10321'],
  ['marketplace', 'high', 'ab', 'Новые карточки 2–4 класс', 'done', '2027-03-20', [.2, .2, .2], [.2, .2, .2], [0, 0, 0], 'UCHITC-10304'],
  ['marketplace', 'high', 'ab', 'Обучение грамоте', 'done', '2027-03-27', [.2, .2, .2], [.2, .2, .2], [0, 0, 0], 'UCHITC-10303'],
  ['trainers', 'high', 'ab', 'Всероссийские лиги марафонов', 'done', '2027-04-10', [.5, .5, .5], [1, 1, .5], [0, 0, 0], 'UCHITC-10355'],
  ['marketplace', 'low', 'all', 'Изменение лого', 'done', '2027-04-17', [.2, .2, .2], [.2, .2, .2], [0, 0, 0], 'UCHITC-10332'],
  ['marketplace', 'low', 'all', 'Новый дизайн плеера автодомашек', 'done', '2027-04-24', [.2, .7, .5], [.2, .7, .5], [0, 0, 0], 'UCHITC-10306'],
  ['trainers', 'high', 'all', 'СТЭМ 2.0 / Территория безопасности', 'done', '2027-05-01', [.5, .5, .5], [.5, .5, .5], [0, 0, 0], 'UCHITC-10314'],
  ['trainers', 'high', 'ab', 'Движение в марафоне ученику и учителю', 'planned', '2027-05-08', [1, 1, .5], [1, 1, .5], [0, 0, 0], 'UCHITC-10337'],
  ['marketplace', 'high', 'ab', 'Выдача готовой проверочной на главной', 'planned', '2027-05-15', [.5, .5, .5], [.5, .5, .5], [0, 0, 0], 'UCHITC-10304'],
  ['trainers', 'middle', 'ab', 'ДЗ по автодомашкам на стороне ученика', 'estimated', '2027-05-22', [.2, .3, .5], [.2, .3, .5], [0, 0, 0], 'UCHITC-10321'],
  ['trainers', 'middle', 'ab', 'Двух- и более кратность в марафоне', 'hold', '', [.2, .2, .2], [.2, .2, .2], [0, 0, 0], 'UCHITC-10337'],
  ['trainers', 'middle', 'ab', 'Мои задания / Разводящая / Адаптив', 'hold', '', [.2, .2, .2], [.2, .2, .2], [0, 0, 0], 'UCHITC-10300'],
  ['marketplace', 'middle', 'ab', 'Моб веб / Главная / Адаптив', 'hold', '', [.2, .2, .2], [.2, .2, .2], [0, 0, 0], 'UCHITC-10295'],
];

const DEMO_FEATURES = [
  { id: 'demo-1', track: 'marketplace', priority: 'high', type: 'Change - Product', exposure: 'ab', abTestName: '', title: 'Карточка материала: быстрый просмотр и выдача ДЗ', status: 'planned', release: '2027-06-05', releaseStrict: false, confluence: '', abLink: '', jiraKey: 'UCHITC-10333', estimates: { primary: { back: 1.5, front: 1, qa: .5 }, groomed: { back: 1.5, front: 1, qa: .5 } }, jiraPoints: { back: 8, front: 4, qa: 2 }, research: 's1', pbr: 's2', source: 'demo', descriptionHtml: '<h3>Контекст</h3><p>Учителю нужен быстрый способ понять содержание материала до выдачи ДЗ.</p><h3>Вариант решения</h3><p>Добавляем быстрый просмотр карточки и действие «Выдать ДЗ» в одном сценарии.</p><h3>Гипотеза</h3><p>Если сократить путь от просмотра до выдачи, то учитель будет чаще выдавать ДЗ.</p><h3>Описание для дизайнера</h3><p>Показываем ключевую информацию о материале, превью и заметную кнопку выдачи.</p>' },
  { id: 'demo-2', track: 'trainers', priority: 'high', type: 'Change - Product', exposure: 'ab', abTestName: '', title: 'Статистика ДЗ: понятный прогресс и следующий шаг', status: 'planned', release: '2027-06-12', releaseStrict: true, confluence: '', abLink: '', jiraKey: 'UCHITC-10360', estimates: { primary: { back: 1, front: 1.5, qa: 1 }, groomed: { back: 1, front: 1.5, qa: 1 } }, jiraPoints: { back: 5, front: 8, qa: 3 }, research: 's1', pbr: 's2', source: 'demo', descriptionHtml: '<h3>Контекст</h3><p>Учителю сложно быстро понять, как класс решает выданное ДЗ.</p><h3>Вариант решения</h3><p>Показываем прогресс класса, разрез по ученикам и ближайший следующий шаг.</p><h3>Гипотеза</h3><p>Если сделать прогресс понятным, то учитель будет чаще возвращаться к статистике и выдавать следующее ДЗ.</p><h3>Описание для дизайнера</h3><p>Собираем прогресс в одном экране, выделяем проблемные места и не перегружаем таблицу.</p>' },
  { id: 'demo-3', track: 'marketplace', priority: 'low', type: 'Run - Product', exposure: 'all', abTestName: '', title: 'Качество и полнота контента для 5–11 классов', status: 'research', release: '2027-06-19', releaseStrict: false, confluence: '', abLink: '', jiraKey: '', estimates: { primary: { back: .5, front: .5, qa: .2 }, groomed: { back: .5, front: .5, qa: .2 } }, jiraPoints: { back: 0, front: 0, qa: 0 }, research: 's1', pbr: '', source: 'demo', descriptionHtml: '<h3>Контекст</h3><p>Нужно понять, хватает ли материалов для регулярной работы учителя в 5–11 классах.</p><h3>Вариант решения</h3><p>Проводим исследование полноты контента и фиксируем пробелы по предметам и классам.</p><h3>Гипотеза</h3><p>Если закрыть ключевые пробелы, то учителя будут чаще использовать маркетплейс.</p><h3>Описание для дизайнера</h3><p>Показываем структуру каталога и отмечаем зоны, в которых не хватает материалов.</p>' },
];

function emptyPlan() { return Object.fromEntries(SPRINTS.map((sprint) => [sprint.id, { back: 0, front: 0, qa: 0 }])); }
function splitPlan(value, start) { if (!value) return []; if (value <= 1) return [[start, value]]; const first = .5; return [[start, first], [Math.min(start + 1, 11), Math.round((value - first) * 10) / 10]]; }
function normalizeRoleValues(values) { return Array.isArray(values) ? Object.fromEntries(ROLES.map((role, index) => [role, Number(values[index] || 0)])) : values; }
function buildPlan(estimates, start) { const normalized = normalizeRoleValues(estimates); const plan = emptyPlan(); ROLES.forEach((role) => splitPlan(normalized[role], start).forEach(([index, value]) => { plan[SPRINTS[index].id][role] = value; })); return plan; }
function sprintCapacityPoints(sprint, role) { return Number(sprint.capacityPoints?.[role] || sprint.capacity[role] * 10 || 0); }
function buildFact(plan, done, jiraPoints = {}) {
  const fact = Object.fromEntries(SPRINTS.map((sprint) => [sprint.id, Object.fromEntries(ROLES.map((role) => [role, null]))]));
  if (!done) return fact;
  ROLES.forEach((role) => {
    const entries = SPRINTS.map((sprint) => ({ sprint, value: Number(plan?.[sprint.id]?.[role] || 0) })).filter(({ value }) => value > 0);
    const totalPlan = entries.reduce((sum, entry) => sum + entry.value, 0);
    const totalPoints = Number(jiraPoints[role] || 0);
    let assigned = 0;
    entries.forEach(({ sprint }, index) => {
      const points = index === entries.length - 1 ? Math.max(0, totalPoints - assigned) : Math.round(totalPoints * (Number(plan[sprint.id][role]) / totalPlan));
      assigned += points;
      fact[sprint.id][role] = { storyPoints: points, percent: sprintCapacityPoints(sprint, role) ? Math.round((points / sprintCapacityPoints(sprint, role)) * 100) : 0 };
    });
  });
  return fact;
}
const JIRA_FACT_SNAPSHOT = {
  'Маркетплейс материалов в ПкУ': { epicKey: 'UCHITC-7094', jiraPoints: { back: 146, front: 79, qa: 41 }, fact: { s1: { back: 33, front: 14, qa: null }, s2: { back: 32, front: 6, qa: null }, s3: { back: 18, front: 19, qa: null }, s4: { back: 5, front: 18, qa: null }, s5: { back: 12, front: 10, qa: 24 }, s6: { back: 10, front: 5, qa: 11 }, s7: { back: 2, front: 2, qa: null }, s8: { back: null, front: null, qa: 3 }, s10: { back: null, front: null, qa: 3 }, s13: { back: 20, front: null, qa: null } } },
  'Грамоты за ДЗ 2.0': { epicKey: 'UCHITC-7847', jiraPoints: { back: 35, front: 35, qa: 11 }, fact: { s6: { back: null, front: 3, qa: null }, s7: { back: null, front: 7, qa: null }, s9: { back: 8, front: 8, qa: null }, s10: { back: 7, front: 7, qa: null }, s11: { back: 8, front: 8, qa: 8 }, s12: { back: 2, front: 2, qa: null }, s13: { back: 4, front: null, qa: 3 } } },
  'Редизайн ПкУ': { epicKey: 'UCHITC-7835', jiraPoints: { back: 49, front: 60, qa: 57 }, fact: { s9: { back: null, front: 11, qa: null }, s11: { back: null, front: 6, qa: null }, s12: { back: 1, front: 4, qa: null }, s14: { back: 14, front: null, qa: null }, s15: { back: 17, front: 2, qa: null }, s16: { back: 3, front: 3, qa: 16 }, s17: { back: 12, front: 34, qa: 30 }, s18: { back: 2, front: null, qa: null }, s19: { back: null, front: null, qa: 11 } } },
  'Отсылка к учителям 2.0. Результаты другого класса': { epicKey: 'UCHITC-7843', jiraPoints: { back: 12, front: 19, qa: 0 }, fact: { s18: { back: 9, front: null, qa: null }, s19: { back: 3, front: null, qa: null } } },
  'Всероссийские лиги марафонов': { epicKey: 'UCHITC-8808', jiraPoints: { back: 44, front: 31, qa: 32 }, fact: { s12: { back: null, front: 10, qa: null }, s13: { back: 17, front: 12, qa: null }, s14: { back: 7, front: 6, qa: 22 }, s15: { back: 15, front: null, qa: 6 }, s16: { back: 1, front: null, qa: null }, s17: { back: null, front: null, qa: 1 }, s19: { back: 1, front: null, qa: null } } },
  'Движение в марафоне ученику и учителю': { epicKey: 'UCHITC-7863', jiraPoints: { back: 4, front: 13, qa: 11 }, fact: { s18: { back: 4, front: 13, qa: null } } },
};

function snapshotFor(title) { return JIRA_FACT_SNAPSHOT[title] || null; }
const SNAPSHOT_SPRINT_BUCKETS = {
  s1: ['s1', 's2'], s2: ['s3', 's4'], s3: ['s5', 's6'],
  s4: ['s7', 's8'], s5: ['s9', 's10'], s6: ['s11', 's12'],
  s7: ['s13', 's14'], s8: ['s15', 's16'], s9: ['s17', 's18', 's19'],
};
const OLD_TO_NEW_SPRINT = Object.fromEntries(Object.entries(SNAPSHOT_SPRINT_BUCKETS).flatMap(([newId, oldIds]) => oldIds.map((oldId) => [oldId, newId])));
function normalizeSnapshotFact(snapshot) {
  if (!snapshot?.fact) return null;
  return Object.fromEntries(SPRINTS.map((sprint) => Object.fromEntries(ROLES.map((role) => {
    const sourceIds = SNAPSHOT_SPRINT_BUCKETS[sprint.id] || [sprint.id];
    const values = sourceIds.map((sourceId) => snapshot.fact[sourceId]?.[role]).filter((value) => value !== undefined && value !== null);
    if (!values.length) return [role, null];
    const storyPoints = values.reduce((sum, value) => sum + Number(typeof value === 'object' ? value.storyPoints || 0 : value), 0);
    return [role, { storyPoints, percent: sprintCapacityPoints(sprint, role) ? Math.round((storyPoints / sprintCapacityPoints(sprint, role)) * 100) : 0 }];
  }))));
}
function migratePlan(plan) { const migrated = emptyPlan(); Object.entries(plan || {}).forEach(([oldId, roles]) => { const newId = SPRINTS.some((sprint) => sprint.id === oldId) ? oldId : (OLD_TO_NEW_SPRINT[oldId] || ''); if (!newId) return; ROLES.forEach((role) => { migrated[newId][role] += Number(roles?.[role] || 0); }); }); return migrated; }
function migrateFact(fact) { const migrated = Object.fromEntries(SPRINTS.map((sprint) => [sprint.id, Object.fromEntries(ROLES.map((role) => [role, null]))])); Object.entries(fact || {}).forEach(([oldId, roles]) => { const newId = SPRINTS.some((sprint) => sprint.id === oldId) ? oldId : (OLD_TO_NEW_SPRINT[oldId] || ''); if (!newId) return; ROLES.forEach((role) => { const value = roles?.[role]; if (value === undefined || value === null) return; const points = Number(typeof value === 'object' ? value.storyPoints || 0 : value); const current = migrated[newId][role]; migrated[newId][role] = { storyPoints: Number(current?.storyPoints || 0) + points, percent: 0 }; }); }); SPRINTS.forEach((sprint) => ROLES.forEach((role) => { const value = migrated[sprint.id][role]; if (value) value.percent = sprintCapacityPoints(sprint, role) ? Math.round((value.storyPoints / sprintCapacityPoints(sprint, role)) * 100) : 0; })); return migrated; }
function migrateFeatureSprintData(feature) { const mapSprint = (value) => { const id = String(value || ''); return SPRINTS.some((sprint) => sprint.id === id) ? id : (OLD_TO_NEW_SPRINT[id] || ''); }; return { ...feature, plan: migratePlan(feature.plan), fact: migrateFact(feature.fact), research: mapSprint(feature.research), pbr: mapSprint(feature.pbr) }; }
function makeImported(seed, index) { const [track, priority, exposure, title, status, release, primary, groomed, jira, jiraKey] = seed; const start = index % 9; const plan = buildPlan(groomed, start); const meta = CONFLUENCE_META[title]; const snapshot = snapshotFor(title); const jiraPoints = snapshot?.jiraPoints || { back: jira[0], front: jira[1], qa: jira[2] }; return { id: `sheet-${index + 1}`, track, priority, type: title.startsWith('[SEO]') ? 'Тех задача / OKR' : 'Change - Product', exposure, abTestName: meta?.abTestName || '', title, status, release, releaseStrict: false, confluence: meta ? confluenceUrl(meta.pageId) : '', abLink: meta?.abTestName ? confluenceUrl(meta.pageId) : '', jiraKey: snapshot?.epicKey || jiraKey, estimates: { primary: Object.fromEntries(ROLES.map((role, i) => [role, primary[i]])), groomed: Object.fromEntries(ROLES.map((role, i) => [role, groomed[i]])) }, jiraPoints, research: index % 4 === 0 ? `s${Math.min(start + 1, 12)}` : '', pbr: index % 5 === 0 ? `s${Math.min(start + 2, 12)}` : '', source: 'google-sheet', descriptionHtml: meta?.description || '', plan, fact: normalizeSnapshotFact(snapshot) || buildFact(plan, status === 'done', jiraPoints), allowOverplan: false }; }
const INITIAL_FEATURES = [];
const KEEP_ORDER = ['Маркетплейс материалов в ПкУ', 'Грамоты за ДЗ 2.0', 'Редизайн ПкУ', 'Отсылка к учителям 2.0. Результаты другого класса', 'Яйца за решение ДЗ в первые 2 дня после выдачи', 'Похвала учителя через инструмент ДЗ', 'Всероссийские лиги марафонов', 'Движение в марафоне ученику и учителю', 'Двух- и более кратность в марафоне'];
const KEEP_TITLES = new Set(KEEP_ORDER);

const STORAGE_KEY = 'planroom-features-v3';
const RESET_KEY = 'planroom-empty-reset-v1';
const state = { features: loadFeatures(), track: 'all', status: 'all', query: '', draggedId: null, editingId: null, showFact: false };
function loadFeatures() { try { if (!localStorage.getItem(RESET_KEY)) { localStorage.removeItem('planroom-features-v2'); localStorage.removeItem(STORAGE_KEY); localStorage.setItem(RESET_KEY, 'applied'); return []; } const saved = localStorage.getItem(STORAGE_KEY); const features = saved ? JSON.parse(saved).map(normalizeFeature) : structuredClone(INITIAL_FEATURES); return features.map((feature) => ({ ...feature, syncStatus: feature.syncStatus || (feature.source === 'local' && !feature.jiraKey && !feature.confluence ? 'pending' : '') })); } catch (error) { console.warn('Не удалось прочитать локальное состояние', error); } return []; }
function persist() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.features)); }
function formatNumber(value) { return Number(value || 0).toLocaleString('ru-RU', { maximumFractionDigits: 1 }); }
function formatDate(value) { if (!value) return 'дата не задана'; return new Date(`${value}T12:00:00`).toLocaleDateString('ru-RU', { day: '2-digit', month: 'short' }).replace(' г.', ''); }
function formatResearchDate(value) { if (!value) return '—'; return new Date(`${value}T12:00:00`).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' }); }
function sprintHasEstimate(feature, sprint) { return ROLES.some((role) => Number(feature.plan?.[sprint.id]?.[role] || 0) > 0); }
function firstPlannedSprint(feature) { return SPRINTS.find((sprint) => sprintHasEstimate(feature, sprint)) || null; }
function lastPlannedSprint(feature) { return [...SPRINTS].reverse().find((sprint) => sprintHasEstimate(feature, sprint)) || null; }
function lastFridayBefore(value) {
  if (!value) return '';
  const date = new Date(`${value}T12:00:00`);
  const daysSinceFriday = (date.getDay() - 5 + 7) % 7 || 7;
  date.setDate(date.getDate() - daysSinceFriday);
  return date.toISOString().slice(0, 10);
}
function researchBriefFor(feature, confluence = feature?.confluence || '') {
  if (!feature?.hasResearch) return '';
  const firstSprint = firstPlannedSprint(feature);
  const lastSprint = lastPlannedSprint(feature);
  const researchSprint = SPRINTS.find((sprint) => sprint.id === feature.research);
  const taskReference = confluence ? `[${feature.title}|${confluence}]` : feature.title || 'Ссылка появится после создания задачи';
  return [
    `1) Задача: ${taskReference}`,
    `2) Цель: ${String(feature.researchGoal || '').trim() || '—'}`,
    '3) Куда идут результаты: В доработку фичи',
    `4) Даты реализации фичи: ${formatResearchDate(lastSprint?.endDate)}`,
    `5) Старт разработки: ${formatResearchDate(firstSprint?.startDate)}`,
    `6) Готовность исследования: ${formatResearchDate(lastFridayBefore(researchSprint?.startDate))}`,
  ].join('\n');
}
function refreshResearchBrief(feature) { feature.researchBrief = researchBriefFor(feature); return feature.researchBrief; }
function priorityLabel(priority) { return { high: 'High', middle: 'Middle', low: 'Low' }[priority] || priority; }
function statusLabel(status) { return { idea: 'Идея', research: 'Рисерч', estimated: 'Оценена', planned: 'В плане', done: 'На проде', hold: 'Холд' }[status] || status; }
function trackLabel(track) { return { simulators: 'Тренажёры', 'self-learning': 'Self-Lerning', pure: 'Pure', marketplace: 'Marketplace', trainers: 'Статистика' }[track] || track; }
const RESEARCH_ROLE_RE = /^\s*[\[(]?\s*(front|back|qa|quality\s+assurance)\s*(?:research|reserch|ресерч|исследован(?:ие|ия|ий)?)\b/iu;
function researchRoleFor(feature) {
  const explicit = String(feature?.researchRole || '').trim().toLowerCase();
  if (ROLES.includes(explicit)) return explicit;
  const match = String(feature?.title || '').match(RESEARCH_ROLE_RE);
  if (!match) return '';
  return match[1].toLowerCase().startsWith('quality') ? 'qa' : match[1].toLowerCase();
}
function isResearchTask(feature) { return Boolean(researchRoleFor(feature)); }
function researchBaseTitle(feature) {
  if (!isResearchTask(feature)) return '';
  return String(feature.title || '')
    .replace(RESEARCH_ROLE_RE, '')
    .replace(/^\s*[:\-–—|/]\s*/, '')
    .replace(/^\s*(?:for|of|по)\s+/iu, '')
    .trim();
}
function normalizedTitle(value) { return String(value || '').toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/giu, ' ').trim(); }
function localPageIdFromUrl(value) { const match = String(value || '').match(/[?&]pageId=(\d+)/i) || String(value || '').match(/\/pages\/(\d+)/i); return match?.[1] || ''; }
function researchTaskMatchesFeature(task, feature) {
  if (!task || !feature || task === feature || !isResearchTask(task) || isResearchTask(feature)) return false;
  const relationIds = [task.parentFeatureId, task.parentId, task.featureId, task.epicId].filter(Boolean).map(String);
  if (relationIds.includes(String(feature.id))) return true;
  const taskEpic = String(task.jiraEpicKey || task.epicKey || task.parentEpicKey || '').trim();
  const featureEpic = String(feature.jiraKey || feature.sync?.epicKey || '').trim();
  if (taskEpic && featureEpic && taskEpic === featureEpic) return true;
  const taskPage = localPageIdFromUrl(task.confluence || task.sync?.confluenceUrl);
  const featurePage = localPageIdFromUrl(feature.confluence || feature.sync?.confluenceUrl);
  if (taskPage && featurePage && taskPage === featurePage) return true;
  const base = normalizedTitle(researchBaseTitle(task));
  const title = normalizedTitle(feature.title);
  return Boolean(base && title && (base === title || base.includes(title) || title.includes(base)));
}
function researchParentFor(task) { return state.features.find((feature) => researchTaskMatchesFeature(task, feature)) || null; }
function readResearchValue(source, sprintId, role) {
  if (!source || typeof source !== 'object') return 0;
  const direct = source?.[sprintId]?.[role];
  const byRole = source?.[role]?.[sprintId];
  const roleValue = source?.[role];
  const value = direct ?? byRole ?? (typeof roleValue === 'number' ? roleValue : 0);
  return Number(value || 0);
}
function researchTaskStoryPoints(task, sprintId, role) {
  if (researchRoleFor(task) !== role) return 0;
  if (state.showFact) {
    const fact = factRecord(task, sprintId, role);
    if (fact) return Number(fact.storyPoints || 0);
  }
  const explicit = readResearchValue(task.researchPlan, sprintId, role) || readResearchValue(task.researchByRole, sprintId, role);
  if (explicit > 0) return explicit;
  const planned = Number(task.plan?.[sprintId]?.[role] || 0);
  if (planned > 0) return planned;
  if (task.research === sprintId) return estimateFor(task, role);
  return 0;
}
function researchTasksFor(feature) {
  const nested = Array.isArray(feature?.researchTasks) ? feature.researchTasks : [];
  const linked = state.features.filter((task) => researchTaskMatchesFeature(task, feature));
  return [...new Map([...nested, ...linked].map((task, index) => [task?.id || `${feature.id}-research-${index}`, task])).values()];
}
function researchPointsForCell(feature, sprintId, role) {
  if (researchRoleFor(feature) === role) return researchTaskStoryPoints(feature, sprintId, role);
  return researchTasksFor(feature).reduce((sum, task) => sum + researchTaskStoryPoints(task, sprintId, role), 0);
}
function visibleFeatures() { const query = state.query.trim().toLowerCase(); return state.features.filter((feature) => !researchParentFor(feature) && (state.track === 'all' || feature.track === state.track) && (state.status === 'all' || feature.status === state.status) && (!query || `${feature.title} ${feature.abTestName} ${feature.jiraKey}`.toLowerCase().includes(query))); }
function estimateFor(feature, role) { return Number(feature.estimates.groomed?.[role] || feature.estimates.primary?.[role] || 0); }
function sumPlan(feature, role, excludeSprint = '') { return SPRINTS.reduce((sum, sprint) => sum + (sprint.id === excludeSprint ? 0 : Number(feature.plan?.[sprint.id]?.[role] || 0)), 0); }
function planDisplayLabel(development, research) { const dev = Number(development || 0); const res = Number(research || 0); if (!res) return dev ? formatNumber(dev) : '—'; return dev ? `${formatNumber(dev + res)} (R=${formatNumber(res)})` : `${formatNumber(res)} (R)`; }
function planOptions(feature, sprintId, role) { const current = Number(feature.plan?.[sprintId]?.[role] || 0); const research = researchPointsForCell(feature, sprintId, role); const remaining = Math.max(0, estimateFor(feature, role) - sumPlan(feature, role, sprintId)); const max = feature.allowOverplan ? 5 : Math.max(current, remaining); return ESTIMATE_OPTIONS.map((value) => ({ value, disabled: value > max && value !== current, label: planDisplayLabel(value, research) })); }
function factRecord(feature, sprintId, role) { const snapshotEntry = Object.entries(JIRA_FACT_SNAPSHOT).find(([title]) => title.trim() === String(feature.title || '').trim()); const snapshot = snapshotEntry?.[1]; const sourceIds = snapshot ? (SNAPSHOT_SPRINT_BUCKETS[sprintId] || [sprintId]) : [sprintId]; const snapshotValues = snapshot ? sourceIds.map((sourceId) => snapshot.fact?.[sourceId]?.[role]).filter((value) => value !== undefined && value !== null) : []; const sourceValue = snapshotValues.length ? { storyPoints: snapshotValues.reduce((sum, value) => sum + Number(typeof value === 'object' ? value.storyPoints || 0 : value), 0) } : feature.fact?.[sprintId]?.[role]; if (sourceValue === null || sourceValue === undefined) return null; const sprint = SPRINTS.find((item) => item.id === sprintId); const storyPoints = Number(typeof sourceValue === 'object' ? sourceValue.storyPoints || 0 : sourceValue); return { storyPoints, percent: sprintCapacityPoints(sprint, role) ? Math.round((storyPoints / sprintCapacityPoints(sprint, role)) * 100) : 0 }; }
function effectiveValue(feature, sprintId, role) { const fact = factRecord(feature, sprintId, role); const research = researchPointsForCell(feature, sprintId, role); if (state.showFact && fact) { const sprint = SPRINTS.find((item) => item.id === sprintId); return sprintCapacityPoints(sprint, role) ? fact.storyPoints / sprintCapacityPoints(sprint, role) : 0; } const development = isResearchTask(feature) ? 0 : Number(feature.plan?.[sprintId]?.[role] || 0); const total = development + research; const sprint = SPRINTS.find((item) => item.id === sprintId); return state.showFact && sprintCapacityPoints(sprint, role) ? total / sprintCapacityPoints(sprint, role) : total; }
function syncStatusLabel(feature) { if (feature.syncStatus === 'synced') return '<span class="tag sync synced">Синхронизировано</span>'; if (feature.syncStatus === 'syncing') return '<span class="tag sync syncing">Синхронизация…</span>'; if (feature.syncStatus === 'error') return `<button class="tag sync error" data-sync="${feature.id}" title="${String(feature.syncError || '').replace(/"/g, '&quot;')}">Повторить синхронизацию</button>`; return feature.source === 'local' ? '<span class="tag sync pending">Ожидает синхронизации</span>' : ''; }
function renderTags(feature) { const epicTag = feature.jiraKey ? `<a class="tag epic-tag" href="https://jira.vk.team/browse/${feature.jiraKey}" target="_blank" rel="noopener">Эпик ${feature.jiraKey}</a>` : ''; const figmaTag = /^https?:\/\/\S+$/i.test(String(feature.figmaUrl || '')) ? `<a class="tag figma-tag" href="${feature.figmaUrl}" target="_blank" rel="noopener">Фигма</a>` : ''; return `<span class="tag release ${feature.releaseStrict ? 'strict' : ''}">${feature.releaseStrict ? '● ' : ''}${formatDate(feature.release)}</span><span class="tag track">${trackLabel(feature.track)}</span>${figmaTag}<span class="tag priority ${feature.priority}">${priorityLabel(feature.priority)}</span><span class="tag exposure">${feature.exposure === 'ab' ? 'АБ' : 'на всех'}</span><span class="tag type">${feature.type.replace(' - Product', '')}</span>${epicTag}${syncStatusLabel(feature)}`; }
function renderPlanSelect(feature, sprintId, role) { const value = Number(feature.plan?.[sprintId]?.[role] || 0); const research = researchPointsForCell(feature, sprintId, role); const options = planOptions(feature, sprintId, role).map(({ value: option, disabled, label }) => `<option value="${option}" ${option === value ? 'selected' : ''} ${disabled ? 'disabled' : ''}>${label}</option>`).join(''); const display = planDisplayLabel(value, research); return `<select class="plan-select ${value > 0 || research > 0 ? 'is-filled has-research' : ''}" data-plan="${feature.id}|${sprintId}|${role}" aria-label="${ROLE_LABELS[role]}: ${display}">${options}</select>`; }
function normalizeFeature(feature) { const meta = CONFLUENCE_META[feature.title]; const demoSeed = DEMO_FEATURES.find((item) => item.id === feature.id); const snapshot = snapshotFor(feature.title); const isGenericConfluence = (url) => String(url || '').includes('pageId=1274743602'); const normalized = meta && feature.source === 'google-sheet' ? { ...feature, confluence: confluenceUrl(meta.pageId), abTestName: meta.abTestName || '', abLink: meta.abTestName ? confluenceUrl(meta.pageId) : '', descriptionHtml: meta.description || feature.descriptionHtml || '' } : { ...feature, confluence: isGenericConfluence(feature.confluence) ? '' : feature.confluence, abLink: isGenericConfluence(feature.abLink) ? '' : feature.abLink }; const syncOverride = MANUAL_SYNC_OVERRIDES[String(feature.title || '').trim().toLowerCase()] || {}; const hydrated = { ...normalized, ...syncOverride }; const withDescription = demoSeed && !String(hydrated.descriptionHtml || '').includes('Вариант решения') ? { ...hydrated, descriptionHtml: demoSeed.descriptionHtml } : hydrated; const withSnapshot = snapshot ? { ...withDescription, jiraKey: snapshot.epicKey || withDescription.jiraKey, jiraPoints: snapshot.jiraPoints || withDescription.jiraPoints, fact: normalizeSnapshotFact(snapshot) || withDescription.fact } : withDescription; const migrated = migrateFeatureSprintData(withSnapshot); const hasLegacyFact = !snapshot && Object.values(migrated.fact || {}).some((sprintFact) => Object.values(sprintFact || {}).some((value) => typeof value === 'number')); return hasLegacyFact ? { ...migrated, fact: buildFact(migrated.plan || emptyPlan(), migrated.status === 'done', migrated.jiraPoints || {}) } : migrated; }
function renderHeader() { const headers = '<div class="gantt-header"><div class="header-cell">Задача</div><div class="header-cell">Статус</div><div class="header-cell">Первичная оценка</div><div class="header-cell">Jira SP</div>' + SPRINTS.map((sprint) => '<div class="header-cell sprint-head"><strong>' + sprint.date + '</strong></div>').join('') + '</div>'; const rows = DISPLAY_ROLES.map((role) => '<div class="capacity-row"><div class="capacity-label"><span class="live-dot"></span><b>Загрузка · ' + ROLE_LABELS[role] + '</b></div>' + SPRINTS.map((sprint) => { const used = visibleFeatures().reduce((sum, feature) => sum + effectiveValue(feature, sprint.id, role), 0); const percent = Math.round(used * 100); const tone = percent > 100 ? 'over' : percent < 65 ? 'low' : ''; return '<div class="capacity-cell ' + tone + '"><span class="capacity-part plan"><b>' + formatNumber(used) + '</b></span><span class="capacity-part capability"><b>1</b></span><span class="capacity-part load"><b>' + percent + '%</b></span></div>'; }).join('') + '</div>').join(''); return headers + rows; }
function renderRoleLine(role, value, extraClass = '') { return '<div class="role-line ' + extraClass + '"><span class="role-name">' + ROLE_LABELS[role] + '</span><b class="role-value">' + formatNumber(value) + '</b></div>'; }
function renderEstimateBlock(title, values, extraClass = '') { return '<div class="estimate-block ' + extraClass + '"><small>' + title + '</small>' + DISPLAY_ROLES.map((role) => renderRoleLine(role, values?.[role])).join('') + '</div>'; }
function renderPrimarySelect(feature, role) { const value = Number(feature.estimates?.primary?.[role] || 0); const options = ESTIMATE_OPTIONS.map((option) => `<option value="${option}" ${option === value ? 'selected' : ''}>${option ? formatNumber(option) : '—'}</option>`).join(''); return `<select class="primary-estimate-select" data-primary="${feature.id}|${role}" aria-label="Первичная оценка ${ROLE_LABELS[role]}">${options}</select>`; }
function renderPrimaryEstimateBlock(feature) { return '<div class="estimate-block primary-table"><small>Первичная</small>' + DISPLAY_ROLES.map((role) => '<div class="role-line"><span class="role-name">' + ROLE_LABELS[role] + '</span>' + renderPrimarySelect(feature, role) + '</div>').join('') + '</div>'; }
function tableEstimateValues(feature) { const primary = feature.estimates?.primary || {}; const hasPrimary = ROLES.some((role) => Number(primary[role] || 0) > 0); return hasPrimary ? primary : (feature.estimates?.groomed || {}); }
function renderJira(feature) { return DISPLAY_ROLES.map((role) => renderRoleLine(role, feature.jiraPoints?.[role])).join(''); }
function renderSprintCell(feature, sprint) { const phase = feature.pbr === sprint.id ? 'pbr' : (!state.showFact && feature.research === sprint.id ? 'research' : ''); const plans = phase ? '' : '<div class="plan-stack">' + DISPLAY_ROLES.map((role) => renderPlanSelect(feature, sprint.id, role)).join('') + '</div>'; const researchOption = !state.showFact ? '<option value="research" ' + (phase === 'research' ? 'selected' : '') + '>Research</option>' : ''; const phaseControl = '<select class="phase-select ' + (phase ? `is-${phase}` : '') + '" data-phase="' + feature.id + '|' + sprint.id + '" aria-label="Этап в ' + sprint.date + '"><option value="">—</option>' + researchOption + '<option value="pbr" ' + (phase === 'pbr' ? 'selected' : '') + '>PBR</option></select>'; const hasFact = !phase && DISPLAY_ROLES.some((role) => factRecord(feature, sprint.id, role) || researchPointsForCell(feature, sprint.id, role) > 0); const facts = state.showFact && hasFact ? '<div class="fact-stack">' + DISPLAY_ROLES.map((role) => { const fact = factRecord(feature, sprint.id, role); const research = researchPointsForCell(feature, sprint.id, role); const factPoints = fact ? Number(fact.storyPoints || 0) : research; const factLabel = fact ? `${formatNumber(factPoints)} / ${fact.percent}%` : (research ? `${formatNumber(research)} (R)` : ''); return '<div class="fact-value ' + (!factLabel ? 'empty' : '') + '">' + factLabel + '</div>'; }).join('') + '</div><span class="fact-caption">факт</span>' : ''; return '<div class="sprint-cell">' + plans + facts + phaseControl + '</div>'; }
function renderStatusSelect(feature) { const options = ['idea', 'research', 'estimated', 'planned', 'done', 'hold'].map((status) => '<option value="' + status + '" ' + (feature.status === status ? 'selected' : '') + '>' + statusLabel(status) + '</option>').join(''); return '<select class="status-select ' + feature.status + '" data-status="' + feature.id + '" aria-label="Статус задачи">' + options + '</select>'; }
function renderFeature(feature) { const confluence = feature.confluence && !String(feature.confluence).includes('pageId=1274743602') ? feature.confluence : ''; const abLink = feature.abLink && !String(feature.abLink).includes('pageId=1274743602') ? feature.abLink : ''; return '<div class="gantt-row" draggable="true" data-id="' + feature.id + '"><div class="feature-cell"><span class="drag-grip" aria-label="Перетащить">⠿</span><div class="feature-copy"><div class="feature-title">' + (confluence ? '<a href="' + confluence + '" target="_blank" rel="noopener">' + feature.title + '</a>' : feature.title) + '</div><div class="feature-sub">' + renderTags(feature) + '</div>' + (feature.abTestName && abLink ? '<a class="ab-link" href="' + abLink + '" target="_blank" rel="noopener">' + feature.abTestName + '</a>' : feature.abTestName ? '<span class="ab-link">' + feature.abTestName + '</span>' : '') + '</div></div><div class="status-cell">' + renderStatusSelect(feature) + '</div><div class="estimate-cell">' + renderPrimaryEstimateBlock(feature) + '</div><div class="jira-cell">' + renderJira(feature) + '</div>' + SPRINTS.map((sprint) => renderSprintCell(feature, sprint)).join('') + '</div>'; }
function renderGrid() { const features = visibleFeatures(); const content = features.length ? features.map(renderFeature).join('') : '<div class="empty-state"><strong>Ничего не нашли</strong>Попробуй изменить фильтр или добавить новую задачу.</div>'; document.querySelector('#ganttGrid').className = `gantt-grid ${state.showFact ? 'fact-mode' : ''}`; document.querySelector('#ganttGrid').innerHTML = renderHeader() + content; attachHandlers(); }
function render() { renderGrid(); }
function showToast(message) { const toast = document.querySelector('#toast'); toast.textContent = message; toast.classList.add('is-visible'); clearTimeout(showToast.timer); showToast.timer = setTimeout(() => toast.classList.remove('is-visible'), 2800); }
function fillEstimateSelect(id, value) { document.querySelector(`#${id}`).innerHTML = ESTIMATE_OPTIONS.map((option) => `<option value="${option}" ${Number(value) === option ? 'selected' : ''}>${option ? formatNumber(option) : '—'}</option>`).join(''); }
function normalizeAbTestName(value) { return String(value || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''); }
function updateEpicPreview(value) { const link = document.querySelector('#epicLinkPreview'); const key = String(value || '').trim(); if (!key) { link.hidden = true; link.removeAttribute('href'); link.textContent = ''; return; } link.href = `https://jira.vk.team/browse/${encodeURIComponent(key)}`; link.textContent = `Открыть эпик ${key} в Jira`; link.hidden = false; }
function refreshResearchFields() {
  const enabled = document.querySelector('#researchEnabledInput').checked;
  const fields = document.querySelector('#researchFields');
  const typeInput = document.querySelector('#researchTypeInput');
  const goalInput = document.querySelector('#researchGoalInput');
  fields.hidden = !enabled;
  typeInput.required = enabled;
  goalInput.required = enabled;
  typeInput.disabled = !enabled;
  goalInput.disabled = !enabled;
  const current = state.features.find((item) => item.id === state.editingId) || {};
  const draft = { ...current, title: document.querySelector('#titleInput').value.trim(), confluence: document.querySelector('#confluenceInput').value.trim(), hasResearch: enabled, researchGoal: goalInput.value };
  document.querySelector('#researchBriefInput').value = researchBriefFor(draft, draft.confluence);
}
function openModal(feature = null) {
  state.editingId = feature?.id || null;
  document.querySelector('#modalTitle').textContent = feature ? 'Редактировать задачу' : 'Добавить задачу';
  const value = (id, content = '') => { document.querySelector(`#${id}`).value = content ?? ''; };
  value('editingId', feature?.id || '');
  value('titleInput', feature?.title || '');
  value('trackInput', feature?.track || '');
  value('priorityInput', feature?.priority || '');
  value('typeInput', feature?.type || '');
  value('exposureInput', feature?.exposure || '');
  value('statusInput', feature?.status || '');
  value('releaseInput', feature?.release || '');
  document.querySelector('#releaseStrictInput').checked = Boolean(feature?.releaseStrict);
  value('confluenceInput', feature?.confluence || '');
  value('abNameInput', feature?.abTestName || '');
  value('abLinkInput', feature?.abLink || '');
  value('epicInput', feature?.jiraKey || '');
  updateEpicPreview(feature?.jiraKey || '');
  ROLES.forEach((role) => {
    fillEstimateSelect(`primary${role[0].toUpperCase()}${role.slice(1)}`, feature?.estimates?.primary?.[role] ?? 0);
    fillEstimateSelect(`groomed${role[0].toUpperCase()}${role.slice(1)}`, feature?.estimates?.groomed?.[role] ?? 0);
    value(`jira${role[0].toUpperCase()}${role.slice(1)}`, feature?.jiraPoints?.[role] ?? 0);
  });
  document.querySelector('#allowOverplanInput').checked = Boolean(feature?.allowOverplan);
  document.querySelector('#researchEnabledInput').checked = Boolean(feature?.hasResearch);
  value('researchTypeInput', feature?.researchType || '');
  value('researchGoalInput', feature?.researchGoal || '');
  value('researchBriefInput', feature?.researchBrief || '');
  document.querySelector('#descriptionEditor').innerHTML = feature?.descriptionHtml || '';
  refreshResearchFields();
  document.querySelector('#modalBackdrop').hidden = false;
  setTimeout(() => document.querySelector('#titleInput').focus(), 0);
}
function closeModal() { document.querySelector('#modalBackdrop').hidden = true; state.editingId = null; }
function integrationApiUrl(path) {
  const bridgeBase = String(window.PLANROOM_SHARED_CONFIG?.bridgeBase || '').replace(/\/$/, '');
  return bridgeBase ? `${bridgeBase}${path}` : path;
}
async function syncFeature(feature) {
  feature.syncStatus = 'syncing';
  feature.syncError = '';
  persist();
  render();
  try {
    const response = await fetch(integrationApiUrl('/api/sync'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(feature) });
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error(result.error || 'Сервер синхронизации вернул ошибку');
    const sync = result.sync || {};
    const syncedFact = sync.fact || sync.feature?.fact;
    feature.syncStatus = 'synced';
    feature.confluence = sync.confluenceUrl || feature.confluence || '';
    feature.jiraKey = sync.epicKey || feature.jiraKey || '';
    feature.jiraPoints = sync.jiraPoints || feature.jiraPoints || {};
    feature.fact = syncedFact || feature.fact || {};
    feature.sync = sync;
    refreshResearchBrief(feature);
    persist();
    render();
    showToast('Созданы страница Confluence и Epic Jira. Стандартные задачи создаёт Jira automation.');
    scheduleOrderSync();
  } catch (error) {
    feature.syncStatus = 'error';
    feature.syncError = error.message;
    refreshResearchBrief(feature);
    persist();
    render();
    showToast(`Синхронизация не выполнена: ${error.message}`);
  }
}
let orderSyncTimer = null;
let orderSyncInFlight = false;
let orderSyncQueued = false;
function orderSyncItems() {
  return state.features.map((feature, position) => ({
    id: feature.id,
    position,
    confluencePageId: feature.sync?.confluencePageId || '',
    confluenceUrl: feature.confluence || feature.sync?.confluenceUrl || '',
    epicKey: feature.jiraKey || feature.sync?.epicKey || '',
  }));
}
async function syncFeatureOrder() {
  if (orderSyncInFlight) { orderSyncQueued = true; return; }
  const items = orderSyncItems();
  if (items.length < 2) return;
  orderSyncInFlight = true;
  try {
    const response = await fetch(integrationApiUrl('/api/sync-order'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items }) });
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error(result.error || 'Сервер синхронизации порядка вернул ошибку');
    showToast('Порядок синхронизирован с Jira и Confluence.');
  } catch (error) {
    showToast(`Порядок сохранён локально, но не синхронизирован: ${error.message}`);
  } finally {
    orderSyncInFlight = false;
    if (orderSyncQueued) {
      orderSyncQueued = false;
      scheduleOrderSync();
    }
  }
}
function scheduleOrderSync() {
  clearTimeout(orderSyncTimer);
  orderSyncTimer = setTimeout(() => void syncFeatureOrder(), 350);
}
async function saveFeature(event) {
  event.preventDefault();
  const roleValue = (prefix, role) => Number(document.querySelector(`#${prefix}${role[0].toUpperCase()}${role.slice(1)}`).value || 0);
  const title = document.querySelector('#titleInput').value.trim();
  const exposure = document.querySelector('#exposureInput').value;
  const confluence = document.querySelector('#confluenceInput').value.trim();
  const epicKey = document.querySelector('#epicInput').value.trim();
  const hasResearch = document.querySelector('#researchEnabledInput').checked;
  const researchType = document.querySelector('#researchTypeInput').value;
  const researchGoal = document.querySelector('#researchGoalInput').value.trim();
  if (!title) return;
  if (hasResearch && !researchType) {
    document.querySelector('#researchTypeInput').focus();
    showToast('Выберите вид исследования.');
    return;
  }
  if (hasResearch && !researchGoal) {
    document.querySelector('#researchGoalInput').focus();
    showToast('Заполните цель исследования.');
    return;
  }
  const payload = {
    track: document.querySelector('#trackInput').value,
    priority: document.querySelector('#priorityInput').value,
    type: document.querySelector('#typeInput').value,
    exposure,
    abTestName: exposure === 'ab' ? normalizeAbTestName(document.querySelector('#abNameInput').value) : '',
    abLink: document.querySelector('#abLinkInput').value.trim(),
    title,
    status: document.querySelector('#statusInput').value,
    release: document.querySelector('#releaseInput').value,
    releaseStrict: document.querySelector('#releaseStrictInput').checked,
    confluence,
    jiraKey: epicKey,
    estimates: {
      primary: Object.fromEntries(ROLES.map((role) => [role, roleValue('primary', role)])),
      groomed: Object.fromEntries(ROLES.map((role) => [role, roleValue('groomed', role)])),
    },
    jiraPoints: Object.fromEntries(ROLES.map((role) => [role, Number(document.querySelector(`#jira${role[0].toUpperCase()}${role.slice(1)}`).value || 0)])),
    descriptionHtml: sanitizeHtml(document.querySelector('#descriptionEditor').innerHTML),
    allowOverplan: document.querySelector('#allowOverplanInput').checked,
    hasResearch,
    researchType: hasResearch ? researchType : '',
    researchGoal: hasResearch ? researchGoal : '',
  };
  const isNew = !state.editingId;
  let feature;
  if (!isNew) {
    const index = state.features.findIndex((item) => item.id === state.editingId);
    feature = { ...state.features[index], ...payload };
    refreshResearchBrief(feature);
    state.features[index] = feature;
    showToast('Задача обновлена.');
  } else {
    const id = `task-${Date.now()}`;
    feature = { id, ...payload, research: '', pbr: '', source: 'local', syncStatus: 'pending', plan: emptyPlan(), fact: Object.fromEntries(SPRINTS.map((sprint) => [sprint.id, { back: null, front: null, qa: null }])) };
    refreshResearchBrief(feature);
    state.features.push(feature);
    showToast('Задача добавлена. Запускаю синхронизацию…');
  }
  persist();
  render();
  closeModal();
  if (isNew) void syncFeature(feature);
}
function sanitizeHtml(html) { return String(html || '').replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '').replace(/\son\w+="[^"]*"/gi, ''); }
function insertAtCursor(html) { document.querySelector('#descriptionEditor').focus(); document.execCommand('insertHTML', false, html); }
function attachHandlers() { document.querySelectorAll('.gantt-row').forEach((row) => { row.addEventListener('dragstart', () => { state.draggedId = row.dataset.id; row.classList.add('dragging'); }); row.addEventListener('dragend', () => row.classList.remove('dragging')); row.addEventListener('dragover', (event) => event.preventDefault()); row.addEventListener('drop', (event) => { event.preventDefault(); const sourceIndex = state.features.findIndex((feature) => feature.id === state.draggedId); const targetIndex = state.features.findIndex((feature) => feature.id === row.dataset.id); if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return; const [source] = state.features.splice(sourceIndex, 1); state.features.splice(targetIndex, 0, source); persist(); render(); showToast('Порядок обновлён.'); }); row.addEventListener('click', (event) => { if (event.target.closest('a,select,button,input,label')) return; openModal(state.features.find((feature) => feature.id === row.dataset.id)); }); }); document.querySelectorAll('[data-status]').forEach((select) => select.addEventListener('change', (event) => { const feature = state.features.find((item) => item.id === event.target.dataset.status); if (!feature) return; feature.status = event.target.value; if (feature.status === 'hold') { const index = state.features.indexOf(feature); if (index >= 0) { state.features.splice(index, 1); state.features.push(feature); } } persist(); render(); showToast(feature.status === 'hold' ? 'Задача перенесена в конец списка.' : 'Статус обновлён.'); })); document.querySelectorAll('[data-primary]').forEach((select) => select.addEventListener('change', (event) => { const [featureId, role] = event.target.dataset.primary.split('|'); const feature = state.features.find((item) => item.id === featureId); if (!feature) return; feature.estimates = { ...(feature.estimates || {}), primary: { ...(feature.estimates?.primary || {}), [role]: Number(event.target.value || 0) } }; persist(); render(); showToast(`Первичная оценка ${ROLE_LABELS[role]} обновлена.`); })); document.querySelectorAll('[data-plan]').forEach((select) => select.addEventListener('change', (event) => { const [featureId, sprintId, role] = event.target.dataset.plan.split('|'); const feature = state.features.find((item) => item.id === featureId); const value = Number(event.target.value); const remaining = estimateFor(feature, role) - sumPlan(feature, role, sprintId); if (value > remaining && !feature.allowOverplan) { event.target.value = feature.plan[sprintId][role] || 0; showToast(`${ROLE_LABELS[role]}: доступно ещё ${formatNumber(Math.max(0, remaining))} спринта.`); return; } feature.plan[sprintId][role] = value; refreshResearchBrief(feature); persist(); render(); if (value > remaining) showToast('План превышает оценку: старую ячейку нужно обнулить вручную.'); })); document.querySelectorAll('[data-phase]').forEach((select) => select.addEventListener('change', (event) => { const [featureId, sprintId] = event.target.dataset.phase.split('|'); const feature = state.features.find((item) => item.id === featureId); const phase = event.target.value; if (phase === 'research') { feature.research = sprintId; feature.pbr = ''; } else if (phase === 'pbr') { feature.pbr = sprintId; feature.research = ''; } else { if (feature.research === sprintId) feature.research = ''; if (feature.pbr === sprintId) feature.pbr = ''; } refreshResearchBrief(feature); persist(); render(); })); }
function reorderEstimateFields() { const boxes = { primary: document.querySelector('.estimate-box:not(.groomed):not(.jira-box)'), groomed: document.querySelector('.estimate-box.groomed'), jira: document.querySelector('.estimate-box.jira-box') }; DISPLAY_ROLES.forEach((role) => { Object.entries(boxes).forEach(([prefix, box]) => { const input = box?.querySelector('#' + prefix + role.charAt(0).toUpperCase() + role.slice(1)); const label = input?.closest('label'); if (label) box.append(label); }); }); }
const openModalWithRoleOrder = openModal;
openModal = function (feature = null) { reorderEstimateFields(); openModalWithRoleOrder(feature); };
function setupEditor() { document.querySelectorAll('[data-command]').forEach((button) => button.addEventListener('click', () => { document.execCommand(button.dataset.command, false); document.querySelector('#descriptionEditor').focus(); })); document.querySelector('#headingTool').addEventListener('change', (event) => { document.execCommand('formatBlock', false, event.target.value); document.querySelector('#descriptionEditor').focus(); }); document.querySelector('#insertLinkButton').addEventListener('click', () => { const url = prompt('URL ссылки'); if (url) document.execCommand('createLink', false, url); }); document.querySelector('#insertTableButton').addEventListener('click', () => insertAtCursor('<table><tbody><tr><th>Параметр</th><th>Значение</th></tr><tr><td></td><td></td></tr></tbody></table><p><br></p>')); document.querySelector('#insertImageButton').addEventListener('click', () => { const url = prompt('URL картинки'); if (url) insertAtCursor(`<img src="${url}" alt="Изображение" style="max-width:100%">`); }); }

document.querySelector('#addButton').addEventListener('click', () => openModal()); document.querySelector('#closeModal').addEventListener('click', closeModal); document.querySelector('#cancelModal').addEventListener('click', closeModal); document.querySelector('#modalBackdrop').addEventListener('click', (event) => { if (event.target.id === 'modalBackdrop') closeModal(); }); document.querySelector('#taskForm').addEventListener('submit', saveFeature); document.querySelector('#epicInput').addEventListener('input', (event) => updateEpicPreview(event.target.value)); document.querySelector('#researchEnabledInput').addEventListener('change', refreshResearchFields); ['titleInput', 'confluenceInput', 'researchGoalInput'].forEach((id) => document.querySelector(`#${id}`).addEventListener('input', refreshResearchFields)); document.querySelector('#searchInput').addEventListener('input', (event) => { state.query = event.target.value; renderGrid(); }); document.querySelector('#trackFilter').addEventListener('change', (event) => { state.track = event.target.value; renderGrid(); }); document.querySelector('#statusFilter').addEventListener('change', (event) => { state.status = event.target.value; renderGrid(); }); document.querySelector('#factToggle').addEventListener('change', (event) => { state.showFact = event.target.checked; render(); showToast(state.showFact ? 'Показан факт. Плановые значения стали серыми.' : 'Показан план.'); }); document.querySelector('#importButton').addEventListener('click', () => { void hydrateExternalSync(); showToast('Запускаю принудительную загрузку оценок из Jira…'); }); document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !document.querySelector('#modalBackdrop').hidden) closeModal(); }); setupEditor(); render(); void retryLocalSync(); void hydrateExternalSync();
async function retryLocalSync() { const candidates = state.features.filter((feature) => feature.source === 'local' && (['pending', 'syncing', 'error'].includes(feature.syncStatus) || !feature.confluence || !feature.jiraKey)); for (const feature of candidates) { try { await syncFeature(feature); } catch (error) { feature.syncStatus = 'error'; feature.syncError = error.message; } } persist(); render(); }
window.planroomRetryLocalSync = retryLocalSync;
window.addEventListener('planroom:owner-ready', (event) => { if (event.detail?.isOwner) void retryLocalSync(); });
async function hydrateExternalSync() { const candidates = state.features.filter((feature) => feature.source === 'local' && feature.id); let changed = false; await Promise.all(candidates.map(async (feature) => { try { const response = await fetch(integrationApiUrl(`/api/sync/${encodeURIComponent(feature.id)}`)); const result = await response.json(); const sync = result.sync || {}; const syncedFact = sync.fact || sync.feature?.fact; const hasResearchTasks = Array.isArray(sync.researchTasks); if (!sync.jiraPoints && !syncedFact && !hasResearchTasks) return; const current = state.features.find((item) => item.id === feature.id); if (!current) return; Object.assign(current, { jiraPoints: { ...(current.jiraPoints || {}), ...(sync.jiraPoints || {}) }, fact: syncedFact || current.fact, jiraKey: sync.epicKey || current.jiraKey, confluence: sync.confluenceUrl || current.confluence, researchTasks: hasResearchTasks ? sync.researchTasks : current.researchTasks, sync: { ...(current.sync || {}), ...sync } }); changed = true; } catch (error) { console.warn('Не удалось подтянуть Jira SP и факт', error); } })); if (changed) { persist(); render(); showToast('Jira SP и фактические данные обновлены по задачам Epic.'); } }
document.addEventListener('click', (event) => { const button = event.target.closest('[data-sync]'); if (!button) return; const feature = state.features.find((item) => item.id === button.dataset.sync); if (feature) { feature.syncStatus = 'pending'; void syncFeature(feature); } });

// Строка уже переставлена локальным обработчиком выше; после всплытия события
// отправляем новый порядок во внешние системы с небольшой задержкой.
document.addEventListener('drop', (event) => {
  if (event.target.closest?.('.gantt-row')) scheduleOrderSync();
}, true);
document.addEventListener('change', (event) => {
  if (event.target.matches?.('[data-status]')) scheduleOrderSync();
}, true);

// Research и PBR могут быть назначены в разных спринтах одновременно.
// Перехватываем фазу до старого обработчика, чтобы он не сбрасывал вторую фазу целиком.
document.addEventListener('change', (event) => {
  const select = event.target.closest?.('[data-phase]');
  if (!select) return;
  event.stopImmediatePropagation();
  const [featureId, sprintId] = select.dataset.phase.split('|');
  const feature = state.features.find((item) => item.id === featureId);
  if (!feature) return;
  const phase = select.value;
  if (phase === 'research') {
    feature.research = sprintId;
    if (feature.pbr === sprintId) feature.pbr = '';
  } else if (phase === 'pbr') {
    feature.pbr = sprintId;
    if (feature.research === sprintId) feature.research = '';
  } else {
    if (feature.research === sprintId) feature.research = '';
    if (feature.pbr === sprintId) feature.pbr = '';
  }
  refreshResearchBrief(feature);
  persist();
  render();
}, true);

// Закрепляем шапку и строки загрузки относительно всей страницы, а не только
// относительно горизонтального контейнера таблицы.
function updatePageStickyRows() {
  const scroll = document.querySelector('#ganttScroll');
  const grid = document.querySelector('#ganttGrid');
  if (!scroll || !grid) return;
  const rows = [...grid.children].filter((element) => element.matches('.gantt-header, .capacity-row')).slice(0, 4);
  if (rows.length < 4) return;
  const heights = rows.map((row) => row.getBoundingClientRect().height);
  const totalHeight = heights.reduce((sum, height) => sum + height, 0);
  const tableRect = scroll.getBoundingClientRect();
  const shouldPin = tableRect.top <= 0 && tableRect.bottom > totalHeight;
  grid.style.paddingTop = shouldPin ? `${totalHeight}px` : '';
  let top = 0;
  rows.forEach((row, index) => {
    if (shouldPin) {
      row.style.position = 'fixed';
      row.style.top = `${top}px`;
      row.style.left = `${tableRect.left}px`;
      row.style.width = `${scroll.scrollWidth}px`;
      row.style.setProperty('--page-sticky-scroll-left', `${-scroll.scrollLeft}px`);
      row.style.zIndex = String(30 - index);
      row.classList.add('page-sticky-row');
    } else {
      row.style.position = '';
      row.style.top = '';
      row.style.left = '';
      row.style.width = '';
      row.style.removeProperty('--page-sticky-scroll-left');
      row.style.zIndex = '';
      row.classList.remove('page-sticky-row');
    }
    top += heights[index];
  });
}

const originalRenderGrid = renderGrid;
renderGrid = function renderGridWithPageSticky() {
  originalRenderGrid();
  requestAnimationFrame(updatePageStickyRows);
};
window.addEventListener('scroll', updatePageStickyRows, { passive: true });
document.querySelector('#ganttScroll')?.addEventListener('scroll', updatePageStickyRows, { passive: true });
requestAnimationFrame(updatePageStickyRows);

// После обычной Jira-синхронизации дополнительно подтягиваем описание из Confluence.
const legacySyncFeature = syncFeature;
syncFeature = async function syncFeatureWithDescription(feature) {
  const result = await legacySyncFeature(feature);
  const descriptionHtml = result?.descriptionHtml || result?.feature?.descriptionHtml;
  const resultFeature = result?.feature || result || {};
  const hasFigmaUrl = Object.prototype.hasOwnProperty.call(resultFeature, 'figmaUrl');
  const hasResearchTasks = Object.prototype.hasOwnProperty.call(resultFeature, 'researchTasks');
  if (descriptionHtml || hasFigmaUrl || hasResearchTasks) {
    if (descriptionHtml) feature.descriptionHtml = descriptionHtml;
    if (hasFigmaUrl) feature.figmaUrl = String(resultFeature.figmaUrl || '');
    if (hasResearchTasks) feature.researchTasks = Array.isArray(resultFeature.researchTasks) ? resultFeature.researchTasks : [];
    persist();
    render();
    window.dispatchEvent(new CustomEvent('planroom:features-updated'));
  }
  return result;
};

const legacyHydrateExternalSync = hydrateExternalSync;
hydrateExternalSync = async function hydrateConfluenceAndJira() {
  let changed = false;
  try {
    const features = state.features.filter((feature) => feature.id && (feature.confluence || feature.source === 'local')).map((feature) => ({
      id: feature.id,
      title: feature.title,
      confluence: feature.confluence,
      descriptionHtml: feature.descriptionHtml,
      jiraKey: feature.jiraKey,
      figmaUrl: feature.figmaUrl,
    }));
    if (features.length) {
      const bridgeBase = String(window.PLANROOM_SHARED_CONFIG?.bridgeBase || '').replace(/\/$/, '');
      const refreshUrl = bridgeBase ? `${bridgeBase}/api/refresh-confluence` : '/api/refresh-confluence';
      const response = await fetch(refreshUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ features }) });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Не удалось обновить описания из Confluence');
      (result.updates || []).forEach((update) => {
        const feature = state.features.find((item) => item.id === update.id);
        if (!feature) return;
        const hasFigmaUpdate = Object.prototype.hasOwnProperty.call(update, 'figmaUrl');
        const hasResearchTasks = Object.prototype.hasOwnProperty.call(update, 'researchTasks');
        if (!update.descriptionHtml && !hasFigmaUpdate && !hasResearchTasks) return;
        Object.assign(feature, { descriptionHtml: update.descriptionHtml || feature.descriptionHtml, figmaUrl: hasFigmaUpdate ? String(update.figmaUrl || '') : feature.figmaUrl, researchTasks: hasResearchTasks ? (Array.isArray(update.researchTasks) ? update.researchTasks : []) : feature.researchTasks, confluence: update.confluenceUrl || feature.confluence, jiraKey: update.epicKey || feature.jiraKey, sync: { ...(feature.sync || {}), confluenceCheckedAt: result.refreshedAt } });
        refreshResearchBrief(feature);
        changed = true;
      });
    }
  } catch (error) {
    console.warn('Не удалось подтянуть описания из Confluence', error);
  }
  await legacyHydrateExternalSync();
  if (changed) { persist(); render(); window.dispatchEvent(new CustomEvent('planroom:features-updated')); showToast('Описания и ссылки из Confluence обновлены.'); }
};

// Проверяем Confluence при открытии и затем не чаще одного раза в неделю, пока планировщик открыт.
setTimeout(() => void hydrateExternalSync(), 0);
setInterval(() => void hydrateExternalSync(), 7 * 24 * 60 * 60 * 1000);
