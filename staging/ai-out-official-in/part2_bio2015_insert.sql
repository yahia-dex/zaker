-- Part 2 batch: biology 2015 first round, question 1(a), 5 mcq with the official answer model.
-- Paper: https://elearnningcontent.blob.core.windows.net/elearnningcontent/content/sec/semester2/Grade3/last_years_Exams/2015/1/Biology/Biology_A_sec3_Examin_1_2015.pdf
-- Answers: answer model pages 3-4 of the same PDF (نموذج إجابة رسمي)

INSERT INTO questions (id,subject,lesson,year,session,body,a,b,c,d,answer,source_page,explanation,figs,ord,hidden,src,kind) VALUES ('bio2015-gm1-001','أحياء','كل الأسئلة',2015,'الدور الأول','السنترولان الموجودان بعنق المشيج المذكر للإنسان يلعبان دورًا في انقسام البويضة المخصبة داخل .........','المبيض','قناة فالوب','الرحم','المهبل','b','1','الإجابة من نموذج إجابة الوزارة المرفق بالورقة (صفحة ٣ من الملف).',NULL,1,0,'verified','mcq');
INSERT INTO questions (id,subject,lesson,year,session,body,a,b,c,d,answer,source_page,explanation,figs,ord,hidden,src,kind) VALUES ('bio2015-gm1-002','أحياء','كل الأسئلة',2015,'الدور الأول','يعد تتابع النيوكليوتيدات في جزء mRNA ضروريًا لتعيين تتابع .........','الأحماض الأمينية في البروتين','الكودونات في DNA','النيوكليوتيدات في الجين','النيوكليوتيدات في مقابل الكودون في tRNA','a','1','الإجابة من نموذج إجابة الوزارة المرفق بالورقة (صفحة ٣ من الملف).',NULL,2,0,'verified','mcq');
INSERT INTO questions (id,subject,lesson,year,session,body,a,b,c,d,answer,source_page,explanation,figs,ord,hidden,src,kind) VALUES ('bio2015-gm1-003','أحياء','كل الأسئلة',2015,'الدور الأول','يحدث التوالد البكرى في جميع الكائنات التالية ما عدا .........','القشريات','الديدان','الحشرات','الإسفنجيات','d','1','الإجابة من نموذج إجابة الوزارة المرفق بالورقة (صفحة ٣ من الملف).',NULL,3,0,'verified','mcq');
INSERT INTO questions (id,subject,lesson,year,session,body,a,b,c,d,answer,source_page,explanation,figs,ord,hidden,src,kind) VALUES ('bio2015-gm1-004','أحياء','كل الأسئلة',2015,'الدور الأول','تقرر نظرية هكسلى أنه عند انقباض العضلة الهيكلية بمساعدة الطاقة يتم سحب مجموعات المتجاورة من .........','الروابط المستعرضة','خيوط الميوسين','خيوط الأكتين','خيوط الميوسين والأكتين','c','1','الإجابة من نموذج إجابة الوزارة المرفق بالورقة (صفحة ٣ من الملف).',NULL,4,0,'verified','mcq');
INSERT INTO questions (id,subject,lesson,year,session,body,a,b,c,d,answer,source_page,explanation,figs,ord,hidden,src,kind) VALUES ('bio2015-gm1-005','أحياء','كل الأسئلة',2015,'الدور الأول','أي مما يلي يمثل تتابع تعرّف الإنزيم قصر ما ؟ .........','3''...G-G-C-C...5''
5''...C-C-G-G...3''','3''...A-G-T-C...5''
5''...T-C-A-G...3''','5''...A-C-C-A...3''
3''...T-G-G-T...5''','5''...A-A-G-G...3''
3''...T-T-C-C...5''','a','1','الإجابة من نموذج إجابة الوزارة المرفق بالورقة (صفحة ٣ من الملف).',NULL,5,0,'verified','mcq');

-- rollback
DELETE FROM questions WHERE id IN ('bio2015-gm1-001','bio2015-gm1-002','bio2015-gm1-003','bio2015-gm1-004','bio2015-gm1-005');
