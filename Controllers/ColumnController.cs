using Base.Enums;
using Base.Models;
using BaseApi.Attributes;
using BaseWeb.Controllers;
using DemoAdm.Services;
using Microsoft.AspNetCore.Mvc;

//修改:DbAdm 改成你的專案 -> AdoptAdm
//修改:Column 改成你的controller -> Maker
//修改:[XgLogin], [XgProgAuth(xx)]先註解,因為暫不考慮用戶權限
namespace DemoAdm.Controllers
{
    //[XgLogin]
    public class ColumnController : BaseCrudCtrl
    {
        //顯示查詢畫面
        [XgProgAuth(CrudEnum.Read)]
        public async Task<ActionResult> Read()
        {
            //修改:如果沒有下拉欄位則不必設定ViewBag
            ViewBag.Projects = await _XpCode.ProjectsA();   //for 下拉欄位
            return View();
        }

        //傳回一頁資料
        [HttpPost]
        [XgProgAuth(CrudEnum.Read)]
        public async Task<ContentResult> GetPage(DtDto dt)
        {
            return JsonToCnt(await new ColumnRead().GetPageA(dt));
        }

        public override ColumnEdit EditSvc()
        {
            return new ColumnEdit(Ctrl);
        }

    }//class
}