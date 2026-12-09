import javax.lang.model.SourceVersion;

public class Keywords {
  public static void main(String[] args) {
    String[] candidates = {
      "abstract","as","assert","boolean","break","byte","case","catch","char","class","const","continue",
      "default","do","double","else","enum","extends","false","final","finally","float","for","fun","goto",
      "if","implements","import","in","instanceof","int","interface","is","long","native","new","null",
      "object","package","private","protected","public","return","short","static","strictfp","super","switch",
      "synchronized","this","throw","throws","transient","true","try","typealias","typeof","val","var","void",
      "volatile","when","while","_","record","yield","sealed","permits","non-sealed","module","exports","opens",
      "requires","transitive","to","with","uses","provides","open","data","value","inline"
    };
    int count = 0;
    for (String c : candidates) {
      if (SourceVersion.isKeyword(c)) { System.out.println(c); count++; }
    }
    System.err.println("java isKeyword count among candidates: " + count);
  }
}
