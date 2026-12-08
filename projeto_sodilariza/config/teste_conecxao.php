<?php
/*include 'conexao_exemplo.php';
if ($conexao->coneect_error){
  echo '<h2>conexao bem sucedida</h2>';
}else{

echo '<h2>conexao bem-sucessedida</h2>'
}*/
require_once'conexao.php';
$snt = $pdo->query('SELECT count(*) as total from campanhas');
$resultado = $snt->fetch();
echo'<h2>Total de campanhas:<strong>'.$resultado['total'].'</strong></h2>';
?>