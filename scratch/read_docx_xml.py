import xml.etree.ElementTree as ET
import os
import sys

def extract_text_from_xml(xml_path):
    if not os.path.exists(xml_path):
        return "File not found."
    
    tree = ET.parse(xml_path)
    root = tree.getroot()
    
    # Namespaces
    ns = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
    
    text = []
    for paragraph in root.findall('.//w:p', ns):
        p_text = ""
        for run in paragraph.findall('.//w:r', ns):
            t = run.find('.//w:t', ns)
            if t is not None:
                p_text += t.text
        if p_text:
            text.append(p_text)
            
    return "\n".join(text)

if __name__ == "__main__":
    sys.stdout.reconfigure(encoding='utf-8')
    xml_file = r'd:\my-app\temp_docx_extract\word\document.xml'
    print(extract_text_from_xml(xml_file))
