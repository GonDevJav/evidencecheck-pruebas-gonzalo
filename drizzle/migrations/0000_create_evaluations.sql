CREATE TABLE public.evaluations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_name text NOT NULL,
  product_name text NOT NULL,
  claim text NOT NULL,
  reference text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  reference_found boolean,
  verdict text,
  article_title text,
  authors text,
  publication_year int,
  excerpt text,
  rationale text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX evaluations_created_at_idx ON public.evaluations (created_at desc);
ALTER TABLE public.evaluations ENABLE ROW LEVEL SECURITY;
INSERT INTO public.evaluations (vendor_name, product_name, claim, reference, status, reference_found, verdict, article_title, authors, publication_year, excerpt, rationale) VALUES
('Aidoc','BriefCase ICH','Detects intracranial hemorrhage on non-contrast CT with sensitivity above 95%.','Ginat DT. Analysis of head CT scans flagged by deep learning software for acute intracranial hemorrhage. Neuroradiology. 2020;62:335-340.','analyzed',true,'partially_supported','Analysis of head CT scans flagged by deep learning software for acute intracranial hemorrhage','Ginat DT',2020,'The software demonstrated an overall sensitivity of 88.7% and specificity of 94.2% for acute ICH.','The study confirms clinically useful performance, but reported sensitivity is below the 95% claimed.'),
('Lunit','INSIGHT CXR','Improves radiologist detection of lung nodules on chest X-rays.','Nam JG et al. Development and validation of deep learning-based automatic detection algorithm for malignant pulmonary nodules on chest radiographs. Radiology. 2019;290(1):218-228.','analyzed',true,'supported','Development and Validation of Deep Learning-based Automatic Detection Algorithm for Malignant Pulmonary Nodules on Chest Radiographs','Nam JG, Park S, Hwang EJ, et al.',2019,'Radiologists'' nodule-detection performance was enhanced when assisted by the algorithm.','The cited reader study directly supports improved detection with AI assistance.'),
('MedVision Labs','CardioScan Pro','Reduces cardiology reporting time by 60%.','Smith J. AI in echo reporting. J Cardiac AI. 2023;4:12-19.','pending',null,null,null,null,null,null,null);